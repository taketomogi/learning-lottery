# きょうのチャレンジくじ

iPadのSafariで使う、小学3年生向けの5択くじWebアプリです。外部ライブラリやサーバー側の処理は使わず、候補は利用中のブラウザに保存します。

## Macで起動してiPadから試す

1. MacとiPadを同じWi-Fiに接続します。
2. このフォルダで次を実行します。

   ```sh
   python3 -m http.server 8000 --bind 0.0.0.0
   ```

3. MacのWi-Fi側IPアドレスを確認します。

   ```sh
   ipconfig getifaddr en0
   ```

4. iPadのSafariで `http://<MacのIPアドレス>:8000` を開きます。

サーバーを止めるときは、Macのターミナルで `Ctrl+C` を押します。Macのファイアウォールが接続を確認した場合は、Pythonからの受信接続を許可してください。

## 使い方

- 箱のボタンをタップすると、くじが1つ選ばれます。
- 「せってい」から「毎回ランダム」と「引いたら減る」を選べます。引いたら減るモードでは、引いた候補は補充するまで再び出ません。
- 「せってい」から5つの候補を編集できます。
- 候補、モード、残りのくじは、その端末・ブラウザの`localStorage`に保存されます。iPadとMacの間では共有されません。
- Safariで公開URLを開き、共有メニューからホーム画面に追加すると、アイコンから起動できます。

## GitHub Pagesで公開する

公開先は`taketomogi/learning-lottery`、サイトURLは`https://taketomogi.github.io/learning-lottery/`を想定しています。

1. MacのターミナルでGitHub CLIをインストールし、ブラウザでGitHubにログインします。

   ```sh
   brew install gh
   gh auth login --hostname github.com --git-protocol https --web
   gh auth status
   ```

2. このフォルダで変更をコミットし、Public repositoryを作ってpushします。

   ```sh
   git add .nojekyll .github/workflows/pages.yml README.md app.js index.html styles.css 設計doc.md
   git commit -m "Prepare learning lottery for GitHub Pages"
   gh repo create learning-lottery --public --source=. --remote=origin --push
   ```

3. GitHubの`taketomogi/learning-lottery`で **Settings → Pages** を開き、Build and deploymentのSourceを **GitHub Actions** に設定します。
4. `main`にpushするとGitHub Actionsが公開し、`https://taketomogi.github.io/learning-lottery/`で確認できます。

ChatGPT側のGitHub連携はCLIとは別です。ChatGPTの **Settings → Apps（またはPlugins）→ GitHub → Connect** から接続し、許可するリポジトリは必要なものだけを選びます。

## 公開時の安全性

- このアプリにはサーバー処理、ログイン、外部API、データ送信処理がありません。候補・モード・残りのくじは、使っているブラウザ内にだけ保存されます。
- 公開リポジトリではソースコードも公開されます。パスワード、アクセストークン、子どもの個人情報などをソースや画面に入れないでください。
- サイトを見たり使ったりする人が、リポジトリや他の利用者のブラウザ保存データを書き換える機能はありません。リポジトリへの変更はGitHubアカウントの書き込み権限が必要です。
- GitHubアカウントでは2要素認証を有効にし、共同編集者を追加しない運用にします。必要なら`main`への直接pushを制限するブランチ保護も設定してください。
- 公開サイトへのアクセス数そのものは制限できません。GitHub Pagesには帯域やリクエストの利用制限があり、大量アクセス時には表示制限や一時的な利用不可が起きる可能性があります。

この構成は個人利用向けの静的サイトです。GitHub Pagesは公開サイトとして配信されるため、秘密情報を置く場所には使わないでください。
