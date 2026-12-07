# Meu Tanque

Aplicativo de controle de consumo de combustível, despesas, receitas e comparativo etanol x gasolina com sincronização via conta Google (Firebase).

## Como baixar o APK pronto no celular (sem usar computador)
1. Após enviar os arquivos para o GitHub, aguarde o workflow **Gerar APK** terminar com sinal verde em **Actions**.
2. Abra a página inicial do repositório no GitHub pelo Chrome do celular e toque em **Releases** (no menu lateral ou no link **Releases**).
3. Na última versão publicada, toque diretamente no arquivo **`Meu-Tanque-vX.X.X.apk`** para baixar.
4. Ao concluir o download, toque no arquivo e confirme **Instalar** (permitindo instalar apps pelo Chrome caso o Android peça).
5. Abra o **Meu Tanque** e entre normalmente com sua conta Google.

> **Importante:** O APK se conecta ao seu aplicativo publicado no **GitHub Pages**, então o **Login com Google** funciona direto pelo Chrome do Android e futuras melhorias visuais aparecem automaticamente dentro do aplicativo sem precisar baixar o APK de novo.

---

## Como ativar o GitHub Pages (caso ainda esteja configurando)
1. Certifique-se de que o repositório esteja **Público** (ou com Pages habilitado).
2. Aguarde o workflow **Publicar no GitHub Pages** concluir em **Actions**.
3. Em **Settings > Pages > Build and deployment > Source**, escolha **Deploy from a branch**, selecione **`gh-pages`** e pasta **`/ (root)`** e clique em **Save**.
4. No **Firebase Console** (`generated-compiler-kklwk`) > **Authentication > Settings > Authorized domains**, adicione `seu-usuario.github.io`.

---

## Instalar direto pelo Chrome (tela cheia sem barra superior)
1. Abra o link do GitHub Pages no **Chrome** do celular Android.
2. Toque em **Instalar app** dentro do próprio **Meu Tanque** (ou no menu `⋮` do Chrome > **Instalar aplicativo**).
3. O app ganha ícone nativo na tela inicial, abre em tela cheia e avisa **Nova atualização disponível** sempre que houver nova versão.

---

## Opcional: assinatura fixa de APK sem computador (1 clique)
Se no futuro você também quiser instalar novos arquivos `.apk` manualmente por cima dos antigos sem desinstalar:
1. No GitHub pelo navegador, abra **Actions > Gerar Chave de Assinatura (1 Clique) > Run workflow**.
2. Quando terminar, baixe o arquivo **`chave-assinatura-meu-tanque`** gerado na execução e abra `SECRETS-PARA-COLAR.txt`.
3. Em **Settings > Secrets and variables > Actions > New repository secret**, cole os 4 valores (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).
