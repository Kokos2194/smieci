package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"

	"golang.org/x/sys/windows"
)

func dataDir() (string, error) {
	d, err := windows.KnownFolderPath(windows.FOLDERID_Documents, 0) // także wtedy, gdy Dokumenty są w OneDrive
	return filepath.Join(d, "Druk KP"), err
}

func openDefault(target string) error {
	verb, _ := windows.UTF16PtrFromString("open")
	t, err := windows.UTF16PtrFromString(target)
	if err != nil {
		return err
	}
	return windows.ShellExecute(0, verb, t, nil, nil, windows.SW_SHOWNORMAL)
}

func openWindow(url string) error {
	for _, p := range []string{
		`${ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe`,
		`${ProgramFiles}\Microsoft\Edge\Application\msedge.exe`,
		`${ProgramFiles}\Google\Chrome\Application\chrome.exe`,
		`${ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe`,
		`${LOCALAPPDATA}\Google\Chrome\Application\chrome.exe`,
	} {
		p = os.Expand(p, os.Getenv)
		if _, err := os.Stat(p); err == nil && exec.Command(p, "--app="+url).Start() == nil {
			return nil
		}
	}
	return openDefault(url)
}

// Kopiuje plik tak jak Ctrl+C w Eksploratorze, żeby Ctrl+V dołączył go do wiadomości.
func copyFileToClipboard(path string) error {
	c := exec.Command("powershell", "-NoProfile", "-NonInteractive", "-STA", "-Command", "$ErrorActionPreference='Stop'; Set-Clipboard -LiteralPath $env:KP_PLIK")
	c.Env = append(os.Environ(), "KP_PLIK="+path)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	if out, err := c.CombinedOutput(); err != nil {
		return errors.New("schowek: " + err.Error() + " " + string(out))
	}
	return nil
}

func showError(msg string) {
	t, _ := windows.UTF16PtrFromString(msg)
	h, _ := windows.UTF16PtrFromString("Druk KP")
	windows.MessageBox(0, t, h, windows.MB_ICONERROR)
}
