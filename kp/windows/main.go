// Druk KP jako program na komputer. Pokazuje index.html w oknie przeglądarki (Edge) i zapisuje
// dane jako zwykłe pliki w folderze Dokumenty\Druk KP. Nasłuchuje tylko na 127.0.0.1, a każde
// żądanie musi mieć losowy klucz, więc inne strony i komputery nie mają dostępu.
package main

import (
	"bytes"
	"crypto/rand"
	"crypto/subtle"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

//go:embed index.html
var page []byte

//go:embed icon-192.png
var icon []byte

type app struct {
	dir, key, host string
	mu             sync.Mutex // pliki
	cmu            sync.Mutex // okna
	clients        map[chan string]bool
	empty          time.Time // od kiedy nie ma otwartego okna
}

func (a *app) pdfs() string { return filepath.Join(a.dir, "Wystawione KP") }

// zapis przez plik tymczasowy: przerwany zapis nie niszczy poprzedniej wersji
func writeFile(path string, b []byte) error {
	f, err := os.CreateTemp(filepath.Dir(path), ".tmp-*")
	if err != nil {
		return err
	}
	_, err = f.Write(b)
	if e := f.Sync(); err == nil {
		err = e
	}
	if e := f.Close(); err == nil {
		err = e
	}
	if err == nil {
		err = os.Rename(f.Name(), path)
	}
	if err != nil {
		os.Remove(f.Name())
	}
	return err
}

// Zwraca zapisane dane. Uszkodzony plik odkłada na bok i sięga po kopię z poprzedniego uruchomienia.
func (a *app) read(name string) ([]byte, error) {
	path := filepath.Join(a.dir, name+".json")
	b, err := os.ReadFile(path)
	if err == nil && json.Valid(b) {
		return b, nil
	}
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, err
	}
	if err == nil {
		if err := os.Rename(path, filepath.Join(a.dir, name+"-uszkodzone-"+time.Now().Format("20060102-150405")+".json")); err != nil {
			return nil, err
		}
	}
	b, err = os.ReadFile(path + ".bak")
	if err == nil && json.Valid(b) {
		return b, nil
	}
	return []byte("null"), nil
}

func cleanName(s string) string {
	s = strings.Map(func(r rune) rune {
		if r < 32 || strings.ContainsRune(`\/:*?"<>|`, r) {
			return '-'
		}
		return r
	}, strings.TrimSuffix(s, ".pdf"))
	if r := []rune(s); len(r) > 100 {
		s = string(r[:100])
	}
	return "KP " + strings.Trim(strings.TrimPrefix(s, "KP"), " .")
}

// Ten sam druk nie tworzy drugiego pliku, a inny druk o tej samej nazwie nie nadpisuje poprzedniego.
func (a *app) storePDF(name string, b []byte) (string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if err := os.MkdirAll(a.pdfs(), 0o755); err != nil {
		return "", err
	}
	name = cleanName(name)
	for i := 1; ; i++ {
		n := name + ".pdf"
		if i > 1 {
			n = fmt.Sprintf("%s (%d).pdf", name, i)
		}
		p := filepath.Join(a.pdfs(), n)
		old, err := os.ReadFile(p)
		if errors.Is(err, os.ErrNotExist) {
			return n, writeFile(p, b)
		}
		if err == nil && bytes.Equal(old, b) {
			return n, nil
		}
		if i > 999 {
			return "", errors.New("za dużo plików o tej nazwie")
		}
	}
}

func (a *app) broadcast(msg string) {
	a.cmu.Lock()
	defer a.cmu.Unlock()
	for c := range a.clients {
		select {
		case c <- msg:
		default:
		}
	}
}

func fail(w http.ResponseWriter, err error) {
	http.Error(w, err.Error(), http.StatusInternalServerError)
}

func (a *app) api(w http.ResponseWriter, r *http.Request) {
	k := r.Header.Get("X-Klucz")
	if r.URL.Path == "/api/okno" {
		k = r.URL.Query().Get("k") // EventSource nie wysyła nagłówków
	}
	if subtle.ConstantTimeCompare([]byte(k), []byte(a.key)) != 1 {
		http.Error(w, "brak dostępu", http.StatusForbidden)
		return
	}
	body := func() ([]byte, bool) {
		b, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 32<<20))
		if err != nil {
			http.Error(w, "niepełne dane", http.StatusBadRequest)
		}
		return b, err == nil
	}
	// pliki z danymi: dane.json i osobno pieczatka.json (zdjęcie jest duże)
	name := map[string]string{"/api/stan": "dane", "/api/pieczatka": "pieczatka"}[r.URL.Path]
	switch r.Method + " " + r.URL.Path {
	case "GET /api/ping": // drugie uruchomienie zaraz otworzy okno, więc nie kończ programu w międzyczasie
		a.cmu.Lock()
		a.empty = time.Now().Add(30 * time.Second)
		a.cmu.Unlock()
	case "GET /api/stan", "GET /api/pieczatka":
		a.mu.Lock()
		b, err := a.read(name)
		a.mu.Unlock()
		if err != nil {
			fail(w, err)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Write(b)
	case "PUT /api/stan", "PUT /api/pieczatka":
		b, ok := body()
		if !ok {
			return
		}
		if !json.Valid(b) {
			http.Error(w, "to nie jest JSON", http.StatusBadRequest)
			return
		}
		a.mu.Lock()
		err := writeFile(filepath.Join(a.dir, name+".json"), b)
		a.mu.Unlock()
		if err != nil {
			fail(w, err)
			return
		}
		a.broadcast(r.Header.Get("X-Okno"))
	case "POST /api/pdf":
		b, ok := body()
		if !ok {
			return
		}
		if !bytes.HasPrefix(b, []byte("%PDF-")) {
			http.Error(w, "to nie jest PDF", http.StatusBadRequest)
			return
		}
		n, err := a.storePDF(r.URL.Query().Get("nazwa"), b)
		if err != nil {
			fail(w, err)
			return
		}
		io.WriteString(w, n)
	case "POST /api/schowek":
		b, ok := body()
		if !ok {
			return
		}
		p := filepath.Join(a.pdfs(), filepath.Base(string(b)))
		if _, err := os.Stat(p); err != nil {
			fail(w, err)
			return
		}
		if err := copyFileToClipboard(p); err != nil {
			fail(w, err)
		}
	case "POST /api/folder":
		p := a.pdfs()
		if err := os.MkdirAll(p, 0o755); err != nil {
			fail(w, err)
			return
		}
		if err := openDefault(p); err != nil {
			fail(w, err)
		}
	case "POST /api/link":
		b, ok := body()
		if !ok {
			return
		}
		u := string(b)
		if !strings.HasPrefix(u, "https://mail.google.com/") && !strings.HasPrefix(u, "https://wa.me/") && !strings.HasPrefix(u, "mailto:?") {
			http.Error(w, "niedozwolony adres", http.StatusBadRequest)
			return
		}
		if err := openDefault(u); err != nil {
			fail(w, err)
		}
	case "GET /api/okno": // otwarte tak długo, jak okno programu; po zamknięciu ostatniego program się kończy
		c := make(chan string, 8)
		a.cmu.Lock()
		a.clients[c] = true
		a.cmu.Unlock()
		defer func() {
			a.cmu.Lock()
			delete(a.clients, c)
			a.empty = time.Now()
			a.cmu.Unlock()
		}()
		w.Header().Set("Content-Type", "text/event-stream")
		fmt.Fprint(w, ": ok\n\n")
		w.(http.Flusher).Flush()
		for {
			select {
			case m := <-c:
				fmt.Fprintf(w, "data: %s\n\n", strings.Map(func(r rune) rune {
					if r < 32 {
						return -1
					}
					return r
				}, m))
				w.(http.Flusher).Flush()
			case <-r.Context().Done():
				return
			}
		}
	default:
		http.NotFound(w, r)
	}
}

func (a *app) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Host != a.host {
		http.Error(w, "brak dostępu", http.StatusForbidden)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.Header().Set("X-Frame-Options", "DENY")
	switch {
	case strings.HasPrefix(r.URL.Path, "/api/"):
		a.api(w, r)
	case r.URL.Path == "/":
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Write(page)
	case r.URL.Path == "/icon-192.png":
		w.Write(icon)
	default:
		http.NotFound(w, r)
	}
}

type running struct{ Host, Key string }

func (x running) url() string { return "http://" + x.Host + "/?k=" + x.Key }
func (x running) alive() bool {
	q, err := http.NewRequest("GET", "http://"+x.Host+"/api/ping", nil)
	if err != nil {
		return false
	}
	q.Header.Set("X-Klucz", x.Key)
	res, err := (&http.Client{Timeout: 2 * time.Second, Transport: &http.Transport{}}).Do(q)
	if err != nil {
		return false
	}
	res.Body.Close()
	return res.StatusCode == 200
}

func run() error {
	dir, err := dataDir()
	if err != nil {
		return err
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	cache, err := os.UserCacheDir()
	if err != nil {
		return err
	}
	cache = filepath.Join(cache, "DrukKP")
	if err := os.MkdirAll(cache, 0o700); err != nil {
		return err
	}
	info := filepath.Join(cache, "dziala.json")

	// program już działa: pokaż tylko drugie okno, żeby dwa programy nie pisały do jednego pliku
	var old running
	if b, err := os.ReadFile(info); err == nil && json.Unmarshal(b, &old) == nil && strings.HasPrefix(old.Host, "127.0.0.1:") && old.alive() {
		return openWindow(old.url())
	}

	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return err
	}
	raw := make([]byte, 24)
	if _, err := rand.Read(raw); err != nil {
		return err
	}
	a := &app{dir: dir, key: hex.EncodeToString(raw), host: ln.Addr().String(), clients: map[chan string]bool{}, empty: time.Now().Add(time.Minute)}
	for _, n := range []string{"dane.json", "pieczatka.json"} {
		p := filepath.Join(dir, n)
		if b, err := os.ReadFile(p); err == nil && json.Valid(b) {
			writeFile(p+".bak", b)
		}
	}
	me := running{a.host, a.key}
	b, _ := json.Marshal(me)
	if err := os.WriteFile(info, b, 0o600); err != nil {
		return err
	}
	defer os.Remove(info)

	errc := make(chan error, 1)
	go func() { errc <- http.Serve(ln, a) }()
	if err := openWindow(me.url()); err != nil {
		return err
	}
	for {
		select {
		case err := <-errc:
			return err
		case <-time.After(time.Second):
			a.cmu.Lock()
			done := len(a.clients) == 0 && time.Since(a.empty) > 8*time.Second
			a.cmu.Unlock()
			if done {
				return nil
			}
		}
	}
}

func main() {
	if err := run(); err != nil {
		showError("Druk KP nie może się uruchomić.\n\n" + err.Error())
		os.Exit(1)
	}
}
