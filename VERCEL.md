# Como Hospedar o Sistema de Presença no Vercel (Grátis)

Este guia prático explica o passo a passo para você publicar este sistema de gerenciamento escolar e de frequência online na nuvem do **Vercel** de forma 100% gratuita. 

Após a publicação, qualquer pessoa autorizada com a senha do sistema poderá acessá-lo por meio de um link público seguro (`https://seu-sistema.vercel.app`) de qualquer celular, tablet ou computador conectado à internet.

---

## 📋 Pré-requisitos
1. Uma conta gratuita no **GitHub** ([github.com](https://github.com/)) - para guardar o código do seu projeto com segurança.
2. Uma conta gratuita no **Vercel** ([vercel.com](https://vercel.com/)) - onde o sistema ficará rodando online.

---

## 🚀 Passo a Passo para Publicação

### Passo 1: Obter o Código do seu Projeto
Como o seu sistema já está totalmente pronto e configurado com o arquivo de distribuição do Vercel (`vercel.json`), você pode exportá-lo diretamente daqui:
1. No menu superior ou de configurações do **Google AI Studio Build**, clique em **Exportar (Export)**.
2. Selecione a opção para exportar para o seu **GitHub** (gerando um novo repositório privado ou público) ou baixe como um arquivo **ZIP**.
3. Se você baixou o **ZIP**, descompacte-o em seu computador e faça o upload dos arquivos para um repositório no seu GitHub.

---

### Passo 2: Importar no Vercel
1. Acesse o painel do [Vercel](https://vercel.com/) e faça login usando sua conta do **GitHub**.
2. Clique no botão azul **"Add New..."** e depois em **"Project"** (Adicionar Novo Projeto).
3. Na lista de repositórios do seu GitHub que aparecerá na tela, localize o repositório deste sistema de presença e clique no botão **"Import"** (Importar).

---

### Passo 3: Configurar e Publicar
O Vercel detectará automaticamente que este é um projeto construído com **Vite** e **React**. Você não precisa alterar nenhuma configuração avançada!

1. Em **Framework Preset**, certifique-se de que está selecionado **Vite**.
2. Deixe o campo **Build Command** (Comando de Construção) e **Output Directory** (Diretório de Saída) com os valores padrões que o Vercel identificar.
3. Clique no botão **"Deploy"** (Implantar) na parte inferior da tela.
4. Aguarde cerca de 1 a 2 minutos enquanto o Vercel compila e gera o seu link online.
5. **Pronto!** O Vercel gerará confetes na tela e fornecerá um link público (exemplo: `https://registro-presenca-escolar.vercel.app`).

---

## 💻 Funcionamento em Rede ("Online em Rede") e Sincronização

Como este sistema foi projetado para ser extremamente rápido, seguro e respeitar a privacidade dos dados, os dados de alunos, professores, turmas e chamadas são armazenados localmente e com total segurança no navegador de cada usuário (**LocalStorage**). 

Para compartilhar informações ou utilizar o sistema em múltiplos computadores ou redes, utilize a funcionalidade de backup inteligente integrada do sistema:

### 📥 Como transferir os dados entre dispositivos:
1. **No dispositivo de origem (ex: Computador da Secretaria):**
   * Vá até o Painel Principal do sistema.
   * Clique em **"Exportar JSON"** (ou no ícone de download de backup).
   * O sistema baixará um arquivo seguro chamado `presenca_backup_...json`.

2. **No dispositivo de destino (ex: Celular do Professor ou Computador do Diretor):**
   * Abra o link do Vercel no outro aparelho.
   * Vá até o Painel Principal.
   * Clique em **"Importar JSON"** (ou faça upload do arquivo).
   * Selecione o arquivo `.json` gerado anteriormente.
   * O sistema carregará instantaneamente toda a base de dados (alunos, frequências, fotos e operadores) de forma automática!

---

## 🛠️ Detalhes Técnicos da Configuração Criada
Para garantir que sua hospedagem funcione perfeitamente, já adicionamos à raiz do projeto o arquivo `vercel.json` contendo as diretivas abaixo:
* **Configuração do framework:** Define o build otimizado para o Vite.
* **URLs Amigáveis:** Evita problemas de rotas ou páginas não encontradas ao recarregar o navegador.
* **Caches de Alta Performance:** Carregamento instantâneo de fontes e assets do sistema na rede de distribuição global (CDN) do Vercel.
