# Meu Tanque

App de controle de consumo de combustível (Capacitor).

## Gerar o APK sem instalar nada (GitHub)
1. Crie um repositório no GitHub e envie todos estes arquivos.
2. Abra a aba Actions > "Gerar APK" > Run workflow.
3. Quando terminar, baixe o artefato `meu-tanque-apk` (contém o app-debug.apk) e instale no celular.

## Gerar o APK no computador (Node 18+, JDK 17 e Android Studio)
```
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
O arquivo fica em `android/app/build/outputs/apk/debug/app-debug.apk`.

Para editar o app, altere `www/index.html` e rode `npx cap sync android` de novo.
Os dados ficam salvos no próprio aparelho.
