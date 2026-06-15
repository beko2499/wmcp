# دليل النشر — Hetzner + Domain (نفّذه بالتوازي مع بناء الكود)

## الجزء 1: إنشاء خادم Hetzner

1. أنشئ حساباً على https://www.hetzner.com/cloud
2. **New Project** → سمّه `wmcp`
3. **Add Server**:
   - **Location:** Falkenstein أو Nuremberg (ألمانيا)
   - **Image:** Ubuntu 24.04
   - **Type:** Arm64 → **CAX31** (8 vCPU / 16GB / 160GB)
   - **Volume:** لا حاجة الآن
   - **Networking:** IPv4 + IPv6 (مفعّلان افتراضياً)
   - **SSH Key:** أضف مفتاحك العام (انظر أدناه لإنشائه)
   - **Backups:** ✅ فعّلها
   - **Name:** `wmcp-prod`
4. **Create & Buy now**

### إنشاء مفتاح SSH (على جهازك Windows، في PowerShell):
```powershell
ssh-keygen -t ed25519 -C "wmcp" -f $HOME\.ssh\wmcp_key
# المفتاح العام للصقه في Hetzner:
Get-Content $HOME\.ssh\wmcp_key.pub
```
انسخ مخرجات الأمر الأخير والصقها في حقل SSH Key بـ Hetzner.

### الاتصال بالخادم بعد إنشائه:
```powershell
ssh -i $HOME\.ssh\wmcp_key root@<SERVER_IP>
```

---

## الجزء 2: شراء النطاق + DNS

1. اشترِ نطاقاً من **Cloudflare** (https://dash.cloudflare.com → Registrar) أو **Namecheap**.
   - مثال: `wmcp.app` أو أي اسم تحبه.
2. إن اشتريت من Namecheap: أضف الموقع لـ Cloudflare (مجاني) وغيّر الـ nameservers.
3. في **Cloudflare DNS**، أضف سجلّين من نوع **A**:

   | Type | Name | Content | Proxy |
   |------|------|---------|-------|
   | A | `mcp` | `<SERVER_IP>` | DNS only (رمادي) |
   | A | `app` | `<SERVER_IP>` | DNS only (رمادي) |

   > ⚠️ مهم: اجعل Proxy = **DNS only** (سحابة رمادية) مبدئياً، لأن Caddy يحتاج الوصول المباشر لإصدار شهادة Let's Encrypt. نفعّل Proxy لاحقاً.

النتيجة: `mcp.yourdomain.com` (خادم MCP) و `app.yourdomain.com` (البوابة).

---

## الجزء 3: تجهيز الخادم (بعد الاتصال SSH)

سأعطيك سكربت التجهيز الكامل لاحقاً عند اكتمال الكود. مبدئياً:
```bash
apt update && apt upgrade -y
# Docker + Compose
curl -fsSL https://get.docker.com | sh
# سنرفع الكود عبر git أو scp ثم docker compose up
```

---

## ما أحتاجه منك بعد التنفيذ:
1. **IP الخادم**
2. **اسم النطاق** الذي اشتريته
3. تأكيد أن `ssh root@<IP>` يعمل

عندها ننشر بأمر واحد.
