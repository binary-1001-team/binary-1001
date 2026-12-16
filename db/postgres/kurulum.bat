@echo off
REM ==================================================================
REM Binary 1001 veritabanini sifirdan kurar (Windows).
REM Calistirma: bu klasorde kurulum.bat dosyasina cift tiklayin.
REM Sifre sorulursa PostgreSQL kurulumunda belirlediginiz sifreyi girin.
REM ==================================================================
chcp 65001 >nul
setlocal
set PGCLIENTENCODING=UTF8
set PGUSER=postgres
set DB=binary1001

REM psql'i bul: once PATH, sonra varsayilan kurulum klasoru
where psql >nul 2>nul && (set PSQL=psql) || (
  for /d %%v in ("C:\Program Files\PostgreSQL\*") do set "PSQL=%%~v\bin\psql.exe"
)
if not defined PSQL (
  echo PostgreSQL bulunamadi. README.md dosyasindaki kurulum adimlarina bakin.
  pause & exit /b 1
)
echo Kullanilan psql: %PSQL%

cd /d "%~dp0"
echo.
echo [1/6] Eski "%DB%" veritabani siliniyor ve yeniden olusturuluyor...
"%PSQL%" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS %DB% WITH (FORCE);" -c "CREATE DATABASE %DB% ENCODING 'UTF8' TEMPLATE template0;" || goto hata

echo [2/6] Migration 001 (temel tablolar)...
"%PSQL%" -q -d %DB% -v ON_ERROR_STOP=1 -f migrations\001_temel_tablolar.sql || goto hata
echo [3/6] Migration 002 (sprint, epic, bagimlilik)...
"%PSQL%" -q -d %DB% -v ON_ERROR_STOP=1 -f migrations\002_sprint_epic_bagimlilik.sql || goto hata
echo [4/6] Migration 003 (Ingilizce degerler, oturum, arama)...
"%PSQL%" -q -d %DB% -v ON_ERROR_STOP=1 -f migrations\003_ingilizce_degerler_oturum_arama.sql || goto hata
echo [5/6] Demo veri...
"%PSQL%" -q -d %DB% -v ON_ERROR_STOP=1 -f seed\demo_veri.sql || goto hata
echo [6/6] Kural testleri...
"%PSQL%" -q -d %DB% -v ON_ERROR_STOP=1 -f test\kurallar_testi.sql || goto hata

echo.
echo Kurulum tamam. pgAdmin'de "%DB%" veritabanina bakabilirsiniz.
pause
exit /b 0

:hata
echo.
echo HATA: yukaridaki mesaja bakin.
pause
exit /b 1
