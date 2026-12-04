; Check the application executable, not every process whose path starts with
; $INSTDIR. That prefix can also match the installer or an unrelated sibling app.
!macro customCheckAppRunning
  Push $R0
  Push $R1
  ${nsProcess::FindProcess} "${APP_EXECUTABLE_FILENAME}" $R0
  ${If} $R0 == 0
    ${IfNot} ${isUpdated}
      MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(appRunning)" /SD IDOK IDOK +2
      Quit
    ${EndIf}
    DetailPrint "$(appClosing)"
    ${nsProcess::CloseProcess} "${APP_EXECUTABLE_FILENAME}" $R0
    StrCpy $R1 0
    ${Do}
      Sleep 250
      ${nsProcess::FindProcess} "${APP_EXECUTABLE_FILENAME}" $R0
      ${If} $R0 != 0
        ${ExitDo}
      ${EndIf}
      IntOp $R1 $R1 + 1
      ${If} $R1 == 20
        ; A renderer or a background process may remain after its window closes.
        ${nsProcess::KillProcess} "${APP_EXECUTABLE_FILENAME}" $R0
      ${EndIf}
      ${If} $R1 >= 40
        MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDRETRY +2
        Quit
        StrCpy $R1 0
      ${EndIf}
    ${Loop}
  ${EndIf}
  ${nsProcess::Unload}
  Pop $R1
  Pop $R0
!macroend
