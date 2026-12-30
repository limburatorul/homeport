; electron-builder keeps a copy of the installer (120 MB) for an updater, which this app doesn't have.
!macro customInstall
  SetShellVarContext current
  Delete "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}"
  RMDir "$LOCALAPPDATA\homeport-desktop-updater"
  ${if} $installMode == "all"
    SetShellVarContext all
  ${endif}
!macroend
