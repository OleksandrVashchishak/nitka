# Пошта на домені fatastudio.com (безкоштовно)

Схема: **ImprovMX** пересилає листи з `*@fatastudio.com` у звичайний Gmail, а **Gmail «Надсилати пошту як»** дає відповідати з адреси на домені. Скриньки на домені немає — усе живе в Gmail.

Стан DNS на 2026-12-17: DNS у GoDaddy (`ns03/ns04.domaincontrol.com`), MX і TXT записів немає. A-записи `@` / `www` → VPS `85.208.51.220` — **їх не чіпати**.

> Для агента: акаунти (ImprovMX, пароль застосунку Google) створює власник сам. Агент веде по кроках і в кінці перевіряє DNS (див. «Перевірка»).

## Крок 1 — ImprovMX

1. improvmx.com → ввести домен `fatastudio.com` і Gmail, куди пересилати.
2. Підтвердити реєстрацію листом у Gmail.
3. **Aliases**: залишити `*` (усе на Gmail) або додати конкретні, напр. `hello`.

Безкоштовний план: 1 домен, лише пересилання (без власного SMTP).

## Крок 2 — DNS у GoDaddy

**My Products → Domains → fatastudio.com → DNS → Add New Record**:

| Type | Name | Value | Priority | TTL |
|------|------|-------|----------|-----|
| MX | `@` | `mx1.improvmx.com` | 10 | 1 Hour |
| MX | `@` | `mx2.improvmx.com` | 20 | 1 Hour |
| TXT | `@` | `v=spf1 include:spf.improvmx.com include:_spf.google.com ~all` | — | 1 Hour |

- SPF-запис на домені має бути **один**. Якщо згодом додається сервіс розсилки з сайту (Resend, Brevo тощо) — дописати його `include:` у цей самий запис, а не створювати другий.
- Через 15–30 хв ImprovMX покаже зелену позначку біля домену.

## Крок 3 — відповідати з `hello@fatastudio.com` у Gmail

1. Акаунт Google → **Безпека → Двоетапна перевірка** (увімкнути, якщо нема) → **Паролі застосунків** → створити, напр. «fatastudio mail».
2. Gmail → **⚙️ → Переглянути всі налаштування → Облікові записи та імпорт → Надсилати пошту як → Додати іншу адресу**:
   - Ім'я: `fata.studio`
   - Адреса: `hello@fatastudio.com`, «Вважати псевдонімом» — залишити
   - SMTP: `smtp.gmail.com`, порт **587**, **TLS**
   - Логін: Gmail повністю; пароль — пароль застосунку з п. 1
3. Gmail надішле код на `hello@fatastudio.com` → він прийде через ImprovMX у той самий Gmail → ввести код.
4. Опційно: там само «Відповідати з тієї ж адреси, на яку надіслано лист».

## Перевірка

```powershell
Resolve-DnsName fatastudio.com -Type MX -Server 8.8.8.8
Resolve-DnsName fatastudio.com -Type TXT -Server 8.8.8.8
```

Очікувано: два MX (`mx1`/`mx2.improvmx.com`) і один TXT зі SPF вище. Далі — надіслати лист з іншої скриньки на `hello@fatastudio.com` і відповісти на нього з Gmail від імені `hello@`.

## Альтернатива

Якщо знадобиться окрема скринька замість пересилання — Zoho Mail Forever Free (до 5 користувачів, лише веб/застосунок Zoho, без IMAP). MX і SPF тоді від Zoho замість ImprovMX.
