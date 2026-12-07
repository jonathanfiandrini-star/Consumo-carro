# Meu Tanque

Aplicativo de controle de consumo de combustível, despesas, receitas e comparativo etanol x gasolina com sincronização via conta Google (Firebase) ou uso local direto no aparelho.

## Como baixar e usar o APK pronto no celular (sem usar computador)
1. Envie as alterações para o GitHub e aguarde o workflow **Gerar APK** terminar com sinal verde em **Actions**.
2. Abra a página inicial do repositório no GitHub pelo Chrome do celular e toque em **Releases**.
3. Baixe o arquivo **`Meu-Tanque-vX.X.X.apk`** e confirme **Instalar** no Android.
4. Ao abrir o aplicativo:
   - Se o GitHub Pages ainda não estiver público, o APK já vai com o aplicativo inteiro embutido dentro dele (sem erro 404): basta tocar em **Usar neste aparelho (sem login)**.
   - Quando o GitHub Pages estiver ativo (HTTP 200), o workflow gera automaticamente o APK conectado à web com **Entrar com Google** e atualizações instantâneas.

---

## Como ativar o GitHub Pages (opcional, para renderizar na web + Login Google)
Em contas gratuitas do GitHub, o GitHub Pages **só funciona em repositórios Públicos**:
1. No repositório do GitHub, abra **Settings > General > Danger Zone > Change repository visibility** e mude para **Public**.
2. Aguarde o workflow **Publicar no GitHub Pages** concluir em **Actions**.
3. Abra **Settings > Pages > Build and deployment > Source**, escolha **Deploy from a branch**, selecione **`gh-pages`** e pasta **`/ (root)`**, e clique em **Save**.
4. No **Firebase Console** (`generated-compiler-kklwk`) > **Authentication > Settings > Authorized domains**, adicione `jonathanfiandrini-star.github.io`.
5. Rode novamente **Actions > Gerar APK > Run workflow** para publicar o APK conectado ao GitHub Pages.

---

## Opcional: assinatura fixa de APK sem computador (1 clique)
Para instalar futuros arquivos `.apk` manualmente por cima dos anteriores sem desinstalar:
1. No GitHub pelo navegador, abra **Actions > Gerar Chave de Assinatura (1 Clique) > Run workflow**.
2. Baixe o arquivo **`chave-assinatura-meu-tanque`** gerado na execução e abra `SECRETS-PARA-COLAR.txt`.
3. Em **Settings > Secrets and variables > Actions > New repository secret**, cadastre os 4 segredos (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).
