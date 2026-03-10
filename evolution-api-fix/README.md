# Evolution API Fix 🚀

WhatsApp REST API com suporte completo a **botões interativos, listas e carrossel** — usando [Baileys](https://github.com/WhiskeySockets/Baileys) com o proto format correto para funcionar no Android, iOS e WhatsApp Web simultaneamente.

> **Por que esse projeto existe?**  
> A Evolution API v2.3.7 oficial tem os botões interativos quebrados (chegam, mas não aparecem). Este projeto reimplementa os endpoints com o formato proto correto do Baileys.

---

## ✨ Recursos

| Tipo | Endpoint |
|------|----------|
| Texto simples | `POST /message/sendText/:instance` |
| Botões (reply, URL, ligação, copiar, PIX) | `POST /message/sendButtons/:instance` |
| Lista interativa | `POST /message/sendList/:instance` |
| Carrossel de cards | `POST /message/sendCarousel/:instance` |
| Mídia (imagem/vídeo) ± botões | `POST /message/sendMedia/:instance` |
| Criar instância | `POST /instance/create/:instance` |
| Ver QR Code | `GET /instance/qr/:instance` |
| Status da instância | `GET /instance/status/:instance` |
| Listar instâncias | `GET /instance/all` |
| Remover instância | `DELETE /instance/delete/:instance` |
| Health check | `GET /health` |

---

## 🔐 Autenticação

Todas as rotas (exceto `/health`) exigem o header:

```
apikey: SUA_CHAVE_API
```

---

## 🚀 Como rodar

### Pré-requisitos
- Node.js >= 18

### 1. Clonar e instalar

```bash
git clone https://github.com/SEU_USUARIO/evolution-api-fix.git
cd evolution-api-fix
npm install
```

### 2. Configurar

```bash
cp .env.example .env
# Edite .env e defina GLOBAL_API_KEY
```

### 3. Iniciar

```bash
# Desenvolvimento (com auto-reload)
npm run dev

# Produção
npm start
```

### 4. Docker

```bash
docker build -t evolution-api-fix .
docker run -d \
  -p 8080:8080 \
  -e GLOBAL_API_KEY=minha-chave-secreta \
  -v $(pwd)/sessions:/app/sessions \
  evolution-api-fix
```

---

## 📖 Exemplos de Payload

### Criar instância e conectar

```bash
# 1. Criar instância
curl -X POST http://localhost:8080/instance/create/minha-instancia \
  -H "apikey: minha-chave"

# 2. Escanear QR Code
curl http://localhost:8080/instance/qr/minha-instancia \
  -H "apikey: minha-chave"
# → retorna { qr: "data:image/png;base64,..." }
```

---

### sendText

```bash
curl -X POST http://localhost:8080/message/sendText/minha-instancia \
  -H "apikey: minha-chave" \
  -H "Content-Type: application/json" \
  -d '{
    "number": "5583999999999",
    "text": "Olá! 👋"
  }'
```

---

### sendButtons — Botões de resposta rápida (reply)

```json
{
  "number": "5583999999999",
  "title": "Olá! Como posso ajudar?",
  "description": "Escolha uma opção abaixo:",
  "footer": "Atendimento automático",
  "buttons": [
    { "type": "reply", "displayText": "Ver produtos", "id": "btn_produtos" },
    { "type": "reply", "displayText": "Falar com atendente", "id": "btn_humano" },
    { "type": "reply", "displayText": "Horários", "id": "btn_horarios" }
  ]
}
```

---

### sendButtons — Botão de URL

```json
{
  "number": "5583999999999",
  "title": "Acesse nosso site",
  "description": "Veja todos os nossos produtos",
  "buttons": [
    { "type": "url", "displayText": "Acessar Site", "url": "https://meusite.com.br" }
  ]
}
```

---

### sendButtons — Botão de ligação

```json
{
  "number": "5583999999999",
  "title": "Precisa de ajuda?",
  "description": "Ligue para nossa equipe",
  "buttons": [
    { "type": "call", "displayText": "Ligar Agora", "phoneNumber": "+5583999999999" }
  ]
}
```

---

### sendButtons — Botão copiar código

```json
{
  "number": "5583999999999",
  "title": "Seu cupom de desconto",
  "description": "Toque para copiar o código",
  "buttons": [
    { "type": "copy", "displayText": "Copiar Cupom", "copyCode": "PROMO2025" }
  ]
}
```

---

### sendButtons — Botão PIX

```json
{
  "number": "5583999999999",
  "title": "Pagamento via PIX",
  "description": "Toque no botão para copiar a chave PIX",
  "buttons": [
    {
      "type": "pix",
      "displayText": "Pagar via PIX",
      "name": "João Silva",
      "keyType": "cpf",
      "key": "000.000.000-00"
    }
  ]
}
```

---

### sendList — Lista interativa

```json
{
  "number": "5583999999999",
  "title": "Cardápio",
  "description": "Selecione o que deseja pedir:",
  "footer": "Delivery disponível",
  "buttonText": "Ver opções",
  "sections": [
    {
      "title": "🍕 Pizzas",
      "rows": [
        { "rowId": "pizza_mussarela", "title": "Mussarela", "description": "R$ 45,00" },
        { "rowId": "pizza_pepperoni", "title": "Pepperoni", "description": "R$ 55,00" }
      ]
    },
    {
      "title": "🥤 Bebidas",
      "rows": [
        { "rowId": "bebida_coca", "title": "Coca-Cola 2L", "description": "R$ 12,00" }
      ]
    }
  ]
}
```

---

### sendCarousel — Carrossel de cards

```json
{
  "number": "5583999999999",
  "cards": [
    {
      "header": "https://exemplo.com/imagem1.jpg",
      "body": "Apartamento 3 quartos - R$ 450.000",
      "footer": "Jardim América",
      "buttons": [
        { "type": "reply", "displayText": "Tenho interesse", "id": "imovel_1" },
        { "type": "url", "displayText": "Ver fotos", "url": "https://meusite.com/imovel/1" }
      ]
    },
    {
      "header": "https://exemplo.com/imagem2.jpg",
      "body": "Casa 4 quartos - R$ 650.000",
      "footer": "Centro",
      "buttons": [
        { "type": "reply", "displayText": "Tenho interesse", "id": "imovel_2" },
        { "type": "call", "displayText": "Ligar agora", "phoneNumber": "+5583999999999" }
      ]
    }
  ]
}
```

---

### sendMedia — Imagem com botões

```json
{
  "number": "5583999999999",
  "mediaType": "image",
  "mediaUrl": "https://exemplo.com/banner.jpg",
  "caption": "Promoção especial! 🎉",
  "buttons": [
    { "type": "reply", "displayText": "Quero!", "id": "promo_aceito" },
    { "type": "url", "displayText": "Ver detalhes", "url": "https://meusite.com/promo" }
  ]
}
```

---

## 📁 Estrutura do projeto

```
evolution-api-fix/
├── src/
│   ├── index.js              # Entry point
│   ├── app.js                # Express + middlewares + rotas
│   ├── config.js             # Variáveis de ambiente
│   ├── logger.js             # Pino logger
│   ├── routes/
│   │   ├── instance.js       # Gerenciamento de instâncias
│   │   └── message.js        # Endpoints de mensagens
│   ├── services/
│   │   └── messageService.js # ⭐ O fix: proto format correto por tipo de botão
│   └── whatsapp/
│       └── connectionManager.js # Baileys multi-instância
├── Dockerfile
├── .env.example
├── .gitignore
└── package.json
```

---

## 🔄 Comparação com Evolution API oficial

| Recurso | Evo Oficial v2.3.7 | **Este projeto** |
|---------|-------------------|-----------------|
| sendText | ✅ | ✅ |
| sendButtons (reply) | ❌ Quebrado | ✅ Funcionando |
| sendButtons (URL/Call/Copy) | ❌ Não suportado | ✅ Suportado |
| sendButtons (PIX) | ❌ Não suportado | ✅ Suportado |
| sendList | ❌ Quebrado | ✅ Funcionando |
| sendCarousel | ❌ Quebrado | ✅ Funcionando |
| Multi-instância | ✅ | ✅ |
| Docker | ✅ | ✅ |
| Open source | ✅ | ✅ |

---

## 📝 Variáveis de ambiente

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `GLOBAL_API_KEY` | `change-me-in-production` | Chave de autenticação |
| `PORT` | `8080` | Porta do servidor |
| `SESSIONS_DIR` | `./sessions` | Diretório das sessões |
| `LOG_LEVEL` | `info` | Nível de log (trace/debug/info/warn/error) |

---

## 📄 Licença

MIT — Livre para usar, modificar e distribuir.
