; electron-builder keeps a copy of the installer (120 MB) for its own updater; this app downloads the whole installer (update.js).
!macro customInstall
  SetShellVarContext current
  Delete "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}"
  RMDir "$LOCALAPPDATA\homeport-desktop-updater"
  ${if} $installMode == "all"
    SetShellVarContext all
  ${endif}
!macroend
