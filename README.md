# Nexo

**Uma plataforma de ferramentas para o trabalho.**

O **Nexo** é uma aplicação modular desenvolvida para centralizar ferramentas de organização, gerenciamento e consulta em um único ambiente.

O projeto reúne diferentes funcionalidades voltadas à rotina operacional, permitindo gerenciar funcionários, organizar escalas de trabalho, registrar divergências financeiras, consultar informações sobre medicamentos e realizar contagens de valores.

Desenvolvido com tecnologias web e integrado ao Android por meio de uma WebView, o Nexo busca oferecer uma experiência consistente tanto no aplicativo instalado quanto na versão executada em navegadores.

---

## Funcionalidades

### 💰 Divergências

Ferramentas para cálculo e acompanhamento de divergências entre valores originais e promocionais.

- Cálculo automático de diferenças de valores.
- Consideração de preços unitários e quantidade de produtos.
- Registro de código do produto, PDV e descrição.
- Inclusão de motivos e informações complementares.
- Histórico de divergências registradas.
- Consulta, edição e exclusão de registros.

### 👥 Funcionários

Gerenciamento das informações dos colaboradores.

- Cadastro de funcionários.
- Identificação por número de crachá.
- Registro de nome e cargo.
- Consulta e gerenciamento dos colaboradores cadastrados.
- Integração com o módulo de escalas.

### 📅 Escalas

Criação e gerenciamento de escalas de trabalho.

- Organização de jornadas por funcionário e período.
- Associação de funcionários aos dias de trabalho.
- Configuração de horários de entrada e saída.
- Registro de folgas e situações especiais.
- Visualização organizada das escalas.
- Geração de imagens PNG para compartilhamento.

### 💊 Medicamentos

Cadastro estruturado de medicamentos e produtos farmacêuticos.

- Registro de nome comercial e laboratório.
- Identificação de medicamentos genéricos, de referência e similares.
- Suporte a múltiplos princípios ativos por medicamento.
- Registro individual de concentrações e unidades.
- Suporte a diferentes formas farmacêuticas.
- Detalhamento de vias de administração, concentrações e embalagens por apresentação.
- Registro de validade e observações.
- Identificação da origem dos registros.
- Controle de editabilidade.
- Identificação única dos registros por UUID.

O módulo permite representar medicamentos com diferentes composições e apresentações, sem limitar um produto a apenas um princípio ativo ou uma forma farmacêutica.

### 💵 Contagem de valores

Ferramenta para contagem de dinheiro em espécie.

- Contagem de cédulas e moedas.
- Organização por denominação.
- Atualização automática dos valores.
- Cálculo do total em tempo real.

### ⚙️ Configurações

Recursos para personalização da experiência de utilização.

- Personalização da aparência.
- Temas e cores de destaque.
- Preferências armazenadas localmente.
- Configuração de lembretes.
- Seleção de dias e horários para notificações.
- Gerenciamento de notificações no Android.

---

## Tecnologias

O Nexo utiliza uma arquitetura híbrida: a interface é desenvolvida com tecnologias web, enquanto o aplicativo Android disponibiliza recursos nativos por meio de interfaces JavaScript-Kotlin.

| Camada | Tecnologia |
|---|---|
| Estrutura | HTML5 |
| Estilização | CSS3 |
| Framework visual | Bootstrap 5 |
| Lógica da interface | JavaScript |
| Aplicativo Android | Kotlin |
| Container web | Android WebView |
| Banco de dados Android | SQLite |
| Banco de dados Web — Medicamentos | IndexedDB |
| Persistência Web — demais módulos | localStorage |
| Notificações | Android Notifications + WorkManager |
| Compartilhamento | Android Share / FileProvider |
| Build | Gradle |

---

## Armazenamento de dados

O Nexo utiliza armazenamento local, com tecnologias diferentes conforme o ambiente de execução.

**Android**
- SQLite para persistência dos dados.
- Integração entre JavaScript e Kotlin por interfaces nativas.
- Armazenamento no próprio dispositivo.

**Web**
- localStorage para os módulos que utilizam armazenamento direto no navegador.
- IndexedDB para o módulo de medicamentos.
- Dados mantidos no armazenamento local do navegador.

Os dados não são sincronizados automaticamente entre dispositivos ou instalações diferentes.

---

## Estrutura do projeto

```text
Nexo/
├── app/
│   └── src/
│       └── main/
│           ├── assets/
│           │   ├── css/
│           │   ├── js/
│           │   ├── images/
│           │   └── *.html
│           │
│           ├── java/
│           │   └── com/bisneto/divergencias/
│           │       ├── MainActivity.kt
│           │       ├── DivergenciaBridge.kt
│           │       ├── MedicamentosBridge.kt
│           │       ├── DatabaseHelper.kt
│           │       └── ...
│           │
│           └── AndroidManifest.xml
│
├── gradle/
├── platform-tools/
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
├── gradlew
├── gradlew.bat
├── CHANGELOG.md
└── README.md
```

A estrutura pode evoluir conforme novos módulos e recursos forem incorporados ao projeto.

---

## Executando o projeto

### Requisitos

Para compilar e executar a versão Android:

- Android Studio ou ambiente compatível com Gradle.
- JDK compatível com a configuração do projeto.
- Android SDK.
- Android SDK Platform 36.
- Dispositivo ou emulador com Android 7.0 ou superior.

### Gerar o APK de depuração

Na raiz do projeto, execute:

```bash
./gradlew clean
./gradlew assembleDebug
```

O APK será gerado em:

```text
app/build/outputs/apk/debug/app-debug.apk
```

### Instalar em um dispositivo Android

Com a depuração USB habilitada e um dispositivo conectado:

```bash
./platform-tools/adb install -r app/build/outputs/apk/debug/app-debug.apk
```

### Executar no navegador

A interface web está localizada em:

```text
app/src/main/assets/
```

Para desenvolvimento local, os arquivos podem ser servidos por um servidor HTTP.

A versão web publicada está disponível em:

https://hbisneto.github.io/nexos

**Observação:** funcionalidades que dependem de interfaces nativas Android, como notificações e compartilhamento nativo, possuem comportamento específico no aplicativo instalado.

---

## Desenvolvimento

O projeto utiliza uma arquitetura modular, separando páginas, estilos, lógica JavaScript e integração nativa.

Entre os princípios adotados estão:

- Separação de responsabilidades entre interface, persistência e integração nativa.
- Reutilização de componentes compartilhados.
- Organização dos módulos de forma independente.
- Compatibilidade entre Android WebView e navegadores modernos.
- Migrações incrementais para preservar dados existentes.
- Armazenamento local, sem dependência obrigatória de um servidor backend.

---

## Histórico de versões

Consulte o arquivo [CHANGELOG.md](CHANGELOG.md) para acompanhar o histórico de alterações, melhorias e correções do projeto.

---

## Licença

© 2026 Bisneto Inc. Todos os direitos reservados.