; electron-builder includes this file in the installer (see "nsis.include" in package.json).
; The setup keeps a copy of itself in %LOCALAPPDATA%\<name>-updater. The next update is rebuilt from
; that copy, so it downloads only the blocks that changed.

; The block map in that folder describes the installer that was there before. Remove it: the app then
; fetches the one that belongs to the copy the setup has just made.
!macro customInstall
  ${GetParent} "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}" $R9
  Delete "$R9\current.blockmap"
!macroend

; Remove the copy with the app. An update also runs this uninstaller, with --updated, while its setup
; runs from that folder: keep the folder then.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ${GetParent} "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}" $R9
    RMDir /r "$R9"
  ${endIf}
!macroend
