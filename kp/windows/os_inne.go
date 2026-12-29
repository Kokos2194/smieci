//go:build !windows

// Wersja do testów poza Windows: folder z KP_DANE, a otwierane adresy i kopiowane pliki wypisuje.
package main

import (
	"errors"
	"fmt"
	"os"
)

func dataDir() (string, error) {
	if d := os.Getenv("KP_DANE"); d != "" {
		return d, nil
	}
	return "", errors.New("ustaw KP_DANE")
}
func openDefault(t string) error         { fmt.Println("OTWORZ", t); return nil }
func openWindow(u string) error          { fmt.Println("OKNO", u); return nil }
func copyFileToClipboard(p string) error { fmt.Println("SCHOWEK", p); return nil }
func showError(m string)                 { fmt.Fprintln(os.Stderr, m) }
