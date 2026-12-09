; Harmonogram – Windows installer (per user, no administrator rights needed)
Unicode true
!include "MUI2.nsh"
!define APP "Harmonogram"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP}"
Name "${APP}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${APP}"
InstallDirRegKey HKCU "Software\${APP}" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "${APP} ${VERSION}"

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Instalacja programu Harmonogram"
!define MUI_WELCOMEPAGE_TEXT "Harmonogram robót – wykres Gantta z etapami, zależnościami między zadaniami i wydrukiem A4–A0 / PDF.$\r$\n$\r$\nProgram zostanie zainstalowany tylko dla Ciebie, bez uprawnień administratora. Na pulpicie i w menu Start pojawi się ikona Harmonogram.$\r$\n$\r$\nKliknij Dalej, aby kontynuować."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP}.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Uruchom Harmonogram"
!define MUI_FINISHPAGE_TEXT "Harmonogram jest zainstalowany. Ikona jest na pulpicie i w menu Start.$\r$\n$\r$\nAby mieć go na pasku zadań: uruchom program, kliknij jego ikonę na pasku zadań prawym przyciskiem i wybierz Przypnij do paska zadań."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Polish"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=${LANG_POLISH} "ProductName" "${APP}"
VIAddVersionKey /LANG=${LANG_POLISH} "FileDescription" "Instalator programu ${APP}"
VIAddVersionKey /LANG=${LANG_POLISH} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_POLISH} "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_POLISH} "LegalCopyright" ""

Section "Harmonogram"
  SetOutPath "$INSTDIR"
  ; the program must be closed to replace its files
  retry:
  IfFileExists "$INSTDIR\${APP}.exe" 0 free
  ClearErrors
  Rename "$INSTDIR\${APP}.exe" "$INSTDIR\${APP}.exe.old"
  IfErrors 0 renamed
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Harmonogram jest uruchomiony. Zamknij go i kliknij Ponów." IDRETRY retry
  Abort
  renamed:
  Delete "$INSTDIR\${APP}.exe.old"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  free:
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"
  CreateShortCut "$DESKTOP\${APP}.lnk" "$INSTDIR\${APP}.exe" "" "$INSTDIR\${APP}.exe" 0
  CreateShortCut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${APP}.exe" "" "$INSTDIR\${APP}.exe" 0
  WriteRegStr HKCU "Software\${APP}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "${APP}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" ${SIZE_KB}
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${APP}.lnk"
  Delete "$SMPROGRAMS\${APP}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\${APP}"
SectionEnd
