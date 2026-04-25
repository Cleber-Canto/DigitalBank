# 🏦 DigitalBank — Sistema Bancário com Microsserviços

> Plataforma bancária completa com arquitetura de microsserviços, comunicação assíncrona via Apache Kafka e frontend moderno em Next.js.

---

## 📌 Sobre o Projeto

O **DigitalBank** é um sistema bancário desenvolvido com foco em arquitetura de microsserviços, onde cada domínio de negócio — autenticação, crédito e pagamentos — é um serviço independente, com banco de dados próprio e comunicação via eventos assíncronos.

O projeto simula um fluxo bancário real: o usuário se cadastra, solicita crédito, e se aprovado, um contrato é gerado automaticamente com parcelas mensais que podem ser pagas individualmente pela interface.

---

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                │
│                    Next.js 14 + TypeScript                      │
│                      localhost:3000                             │
└──────────┬──────────────────┬──────────────────┬───────────────┘
           │                  │                  │
           ▼                  ▼                  ▼
┌──────────────┐   ┌──────────────────┐   ┌──────────────────────┐
│ auth-service │   │  credit-service  │   │   payment-service    │
│   :8081      │   │     :8082        │   │       :8083          │
│              │   │                  │   │                      │
│ Spring Boot  │   │  Spring Boot     │   │   Spring Boot        │
│ Spring Sec.  │   │  Regras de       │   │   Contratos &        │
│ JWT + Redis  │   │  Negócio         │   │   Parcelas           │
└──────┬───────┘   └────────┬─────────┘   └──────────┬───────────┘
       │                    │                         │
       ▼                    │   Apache Kafka          ▼
┌─────────────┐             │  credit.approved  ┌────────────────┐
│  PostgreSQL │             └──────────────────▶│   PostgreSQL   │
│   authdb    │                                 │   paymentdb    │
└─────────────┘        ┌─────────────┐          └────────────────┘
                        │  PostgreSQL │
                        │  creditdb   │
                        └─────────────┘
       ┌─────────┐
       │  Redis  │  ← blacklist de tokens JWT inválidos
       └─────────┘
```

### Fluxo de dados

```
Usuário → [Login] → auth-service → JWT token
       → [Solicitar Crédito] → credit-service → valida renda
                                              → APPROVED
                                              → Kafka: credit.approved ──▶ payment-service
                                                                              → cria Contrato
                                                                              → cria 12 Parcelas
       → [Ver Contratos] → payment-service → lista contratos do usuário
       → [Pagar Parcela] → payment-service → marca parcela como PAID
                                           → se todas pagas → Contrato = PAID
```

---

## 🚀 Tecnologias

### Backend

| Tecnologia | Versão | Uso |
|---|---|---|
| Java | 17 | Linguagem principal dos microsserviços |
| Spring Boot | 3.2 | Framework base de todos os serviços |
| Spring Security | 6.x | Autenticação, CORS, proteção de rotas |
| Spring Data JPA | 3.2 | ORM e acesso ao banco de dados |
| Spring Kafka | 3.x | Producer e consumer de eventos |
| JSON Web Token (JWT) | 0.12.3 | Geração e validação de tokens |
| Redis | 7 | Blacklist de tokens no logout |
| PostgreSQL | 16 | Banco de dados (um por serviço) |
| Apache Kafka | 7.5.0 | Mensageria assíncrona entre serviços |
| Zookeeper | 7.5.0 | Coordenação do cluster Kafka |
| Lombok | — | Redução de boilerplate Java |
| SpringDoc OpenAPI | 2.3.0 | Documentação Swagger automática |

### Frontend

| Tecnologia | Versão | Uso |
|---|---|---|
| Next.js | 14 | Framework React com App Router |
| TypeScript | 5 | Tipagem estática |
| Tailwind CSS | 3.3 | Estilização utilitária |
| React Hook Form | 7.x | Gerenciamento de formulários |
| Zod | 3.x | Validação de schemas |
| Axios | 1.6 | Cliente HTTP para as APIs |
| React Hot Toast | 2.x | Notificações de feedback |
| Lucide React | 0.3 | Ícones |

### Infraestrutura

| Tecnologia | Uso |
|---|---|
| Docker | Containerização de todos os serviços |
| Docker Compose | Orquestração local do ambiente completo |
| Maven | Build dos projetos Java |

---

## 📦 Serviços

### auth-service `localhost:8081`

Responsável por toda a gestão de identidade e acesso.

- Registro de novos usuários com senha criptografada (BCrypt)
- Login com geração de JWT assinado
- Logout com invalidação do token no Redis
- Validação de tokens para outros serviços
- CORS configurado para aceitar o frontend

**Endpoints:**
```
POST /auth/register     → Cadastro de usuário
POST /auth/login        → Login e geração de JWT
POST /auth/logout       → Logout (insere token no Redis blacklist)
GET  /auth/validate     → Valida se o token ainda é ativo
```

---

### credit-service `localhost:8082`

Responsável pela análise e aprovação de crédito.

- Valida renda mínima (R$ 1.000,00)
- Valida valor máximo (R$ 500.000,00)
- Calcula parcela e valida limite de 30% da renda
- Persiste a solicitação no banco
- Se aprovado, publica evento `credit.approved` no Kafka

**Regras de negócio:**
```
Renda mínima   → R$ 1.000,00
Valor máximo   → R$ 500.000,00
Parcela máxima → 30% da renda mensal
Prazo          → 1 a 60 meses
```

**Endpoints:**
```
POST /credit/analyze          → Solicitar análise de crédito
GET  /credit/history/{email}  → Histórico de solicitações
```

---

### payment-service `localhost:8083`

Responsável por contratos e parcelas gerados após aprovação.

- Consome evento `credit.approved` do Kafka
- Cria contrato com valor total e número de parcelas
- Gera parcelas mensais com datas de vencimento
- Permite pagamento individual de parcelas
- Atualiza status do contrato para `PAID` quando todas as parcelas são pagas

**Endpoints:**
```
GET  /payments/contracts/{email}              → Listar contratos do usuário
GET  /payments/contracts/{id}/installments    → Listar parcelas de um contrato
POST /payments/installments/{id}/pay          → Pagar uma parcela
```

---

## 🖥️ Frontend

Interface em Next.js com 4 telas funcionais:

| Tela | Rota | Descrição |
|---|---|---|
| Login / Cadastro | `/login` | Autenticação com alternância entre modos |
| Dashboard | `/dashboard` | Menu principal com acesso às funcionalidades |
| Solicitar Crédito | `/credit` | Formulário com preview de parcela em tempo real |
| Meus Contratos | `/contracts` | Lista de contratos + parcelas + pagamento |

---

## ⚙️ Como executar

### Pré-requisitos

- Docker 24+
- Docker Compose 2+
- 4 GB de RAM disponíveis

### Subir o projeto completo

```bash
# Clonar o repositório
git clone https://github.com/seu-usuario/digital-bank.git
cd digital-bank

# Subir todos os serviços
docker-compose up --build
```

O build compila o Java com Maven dentro do Docker. Na primeira execução leva aproximadamente **5 a 8 minutos**.

### Acessar

| Interface | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Swagger Auth | http://localhost:8081/swagger-ui/index.html |
| Swagger Crédito | http://localhost:8082/swagger-ui/index.html |
| Swagger Pagamento | http://localhost:8083/swagger-ui/index.html |

### Parar o projeto

```bash
docker-compose down
```

### Limpar tudo (volumes, imagens, cache)

```bash
docker-compose down --volumes
docker builder prune -f
```

---

## 🔑 Variáveis de ambiente

Configuradas automaticamente pelo `docker-compose.yml`. Para desenvolvimento local fora do Docker:

```env
# auth-service
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/authdb
SPRING_DATASOURCE_USERNAME=banco
SPRING_DATASOURCE_PASSWORD=banco123
SPRING_REDIS_HOST=localhost
JWT_SECRET=minha-chave-secreta-super-segura-banco-digital-2026

# credit-service
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/creditdb
SPRING_KAFKA_BOOTSTRAP_SERVERS=localhost:9092

# payment-service
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5434/paymentdb
SPRING_KAFKA_BOOTSTRAP_SERVERS=localhost:9092

# frontend (build args)
NEXT_PUBLIC_AUTH_URL=http://localhost:8081
NEXT_PUBLIC_CREDIT_URL=http://localhost:8082
NEXT_PUBLIC_PAYMENT_URL=http://localhost:8083
```

---

## 🗂️ Estrutura do projeto

```
digital-bank/
├── auth-service/
│   ├── src/main/java/com/banco/auth/
│   │   ├── config/          # SecurityConfig, GlobalExceptionHandler
│   │   ├── controller/      # AuthController
│   │   ├── dto/             # RegisterRequest, LoginRequest, AuthResponse
│   │   ├── entity/          # User
│   │   ├── repository/      # UserRepository
│   │   ├── security/        # JwtService
│   │   └── service/         # AuthService
│   ├── Dockerfile
│   └── pom.xml
│
├── credit-service/
│   ├── src/main/java/com/banco/credit/
│   │   ├── config/          # WebConfig (CORS), GlobalExceptionHandler
│   │   ├── controller/      # CreditController
│   │   ├── dto/             # CreditRequest, CreditResponse, CreditApprovedEvent
│   │   ├── entity/          # CreditApplication
│   │   ├── repository/      # CreditApplicationRepository
│   │   └── service/         # CreditService (regras + Kafka producer)
│   ├── Dockerfile
│   └── pom.xml
│
├── payment-service/
│   ├── src/main/java/com/banco/payment/
│   │   ├── config/          # WebConfig (CORS), GlobalExceptionHandler
│   │   ├── controller/      # PaymentController
│   │   ├── dto/             # CreditApprovedEvent
│   │   ├── entity/          # Contract, Installment
│   │   ├── repository/      # ContractRepository, InstallmentRepository
│   │   └── service/         # PaymentService (Kafka consumer + lógica)
│   ├── Dockerfile
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── login/       # Tela de login e cadastro
│   │   │   ├── dashboard/   # Menu principal
│   │   │   ├── credit/      # Solicitação de crédito
│   │   │   └── contracts/   # Contratos e parcelas
│   │   └── lib/
│   │       └── api.ts       # Clientes Axios para os 3 serviços
│   ├── Dockerfile
│   └── package.json
│
└── docker-compose.yml
```

---

## 📡 Comunicação entre serviços

### Síncrona (REST)
O frontend se comunica diretamente com cada microsserviço via HTTP/REST usando Axios. Cada serviço tem seu Swagger disponível.

### Assíncrona (Kafka)

O evento de crédito aprovado é o único fluxo assíncrono do sistema:

```
credit-service (Producer)
  └─▶ Tópico: credit.approved
        └─▶ payment-service (Consumer: group-id = payment-group)
              └─▶ Cria Contract + Installments no banco
```

**Configuração crítica aplicada:**
```yaml
# credit-service — não envia __TypeId__ no header da mensagem
spring.json.add.type.headers: false

# payment-service — ignora headers de tipo, usa o tipo configurado
spring.json.use.type.headers: false
spring.json.value.default.type: com.banco.payment.dto.CreditApprovedEvent
```
Essa configuração é necessária pois os dois serviços têm o mesmo record em pacotes Java diferentes, o que causaria `DeserializationException` silenciosa sem ela.

---

## 🔒 Segurança

- Senhas armazenadas com **BCrypt** (fator de custo padrão)
- Tokens **JWT** assinados com chave secreta configurável
- **Redis** mantém blacklist de tokens após logout — token inválido mesmo antes de expirar
- **Spring Security** em modo stateless com `SessionCreationPolicy.STATELESS`
- CORS configurado para aceitar apenas origens `localhost` em qualquer porta
- Rotas públicas explicitamente listadas; qualquer outra exige token válido

---

## 📄 Licença

MIT — sinta-se livre para usar, modificar e distribuir.
