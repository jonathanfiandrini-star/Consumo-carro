# Meu Tanque

Aplicativo de controle de consumo de combustível, despesas, receitas e comparativo etanol x gasolina com sincronização via conta Google (Firebase).

## Hospedar e renderizar pelo GitHub Pages
1. Envie todos os arquivos deste projeto para o seu repositório no GitHub (branch `main` ou `master`).
2. Certifique-se de que o repositório esteja **Público** (em contas gratuitas do GitHub, o GitHub Pages só funciona em repositórios públicos).
3. Após o workflow **Publicar no GitHub Pages** concluir com sucesso, abra no GitHub **Settings > Pages**.
4. Em **Build and deployment > Source**, selecione **Deploy from a branch**, escolha a branch **`gh-pages`** e a pasta **`/ (root)`**, e clique em **Save**.
5. Em instantes o aplicativo estará disponível em `https://seu-usuario.github.io/seu-repositorio/`.
6. **Importante para o Login Google funcionar no GitHub Pages:**
   - Abra o **Firebase Console** do projeto (`generated-compiler-kklwk`) > **Authentication > Settings > Authorized domains**.
   - Clique em **Add domain** e adicione `seu-usuario.github.io`.

---

## Opção 1 — Instalar como PWA (atualização automática)
1. Abra o link do GitHub Pages no **Chrome** (Android) ou **Safari** (iPhone).
2. Toque em **Instalar app** dentro do próprio aplicativo (ou em *Adicionar à Tela de Início*).
3. Sempre que você enviar uma nova atualização para o GitHub, o GitHub Pages publica a nova versão e o app exibe o aviso **Nova atualização disponível** — basta tocar em **Atualizar agora**, sem precisar baixar APK.

---

## Opção 2 — Gerar APK no GitHub Actions e instalar por cima da versão anterior
Para que o Android permita instalar um novo APK **por cima** do antigo sem precisar desinstalar (evitando o erro *"O app não foi instalado porque entra em conflito com um pacote existente"*), duas regras são obrigatórias:
1. O `versionCode` precisa aumentar a cada versão (o workflow já usa automaticamente o número da execução no GitHub).
2. Todos os APKs precisam usar a **mesma chave de assinatura** (`keystore`).

### Configuração única da chave de assinatura
Rode este comando uma única vez no seu computador (ou GitHub Codespaces) com Java instalado:
```bash
keytool -genkey -v -keystore meu-tanque-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias meutanque
```
Depois, converta o arquivo gerado para Base64:
```bash
base64 -w 0 meu-tanque-release.jks
```
No seu repositório do GitHub, abra **Settings > Secrets and variables > Actions > New repository secret** e cadastre estes 4 segredos:
- `ANDROID_KEYSTORE_BASE64`: conteúdo Base64 gerado acima
- `ANDROID_KEYSTORE_PASSWORD`: senha definida no `keytool`
- `ANDROID_KEY_ALIAS`: `meutanque`
- `ANDROID_KEY_PASSWORD`: senha da chave (geralmente igual à do keystore)

### Como gerar uma nova atualização do APK
1. Envie suas alterações para o GitHub.
2. Abra a aba **Actions > Gerar APK > Run workflow**.
3. Baixe o artefato `meu-tanque-apk` (`meu-tanque-vX.Y.Z.apk`) e instale direto no celular por cima da versão anterior.

> **Nota sobre Login Google no APK:** se você distribuir o app como APK compilado, lembre-se de adicionar a impressão digital **SHA-1** do seu keystore (`keytool -list -v -keystore meu-tanque-release.jks`) nas configurações do app Android no Console do Firebase.
