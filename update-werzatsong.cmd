@echo off
rem Updates WerZatSong to the newest version, after asking. Double-click it,
rem or type update-werzatsong in a terminal in this folder.
cd /d "%~dp0"
rem One block, read whole before it runs: the update can replace this file.
(node scripts\update.js %* & echo. & pause & exit /b)
