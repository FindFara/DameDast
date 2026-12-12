<div align="center" dir="rtl" lang="fa">
  <img src="assets/logo.png" width="92" height="92" alt="نشان دمِ دست">
  <h1>دمِ دست</h1>
  <p>میز کار دوزبانه برای مدیریت مالی شخصی و برنامه‌ریزی روزمره.</p>
  <p>
    <a href="README.md">English</a> ·
    <a href="docs/DEVELOPMENT.md">راهنمای توسعه</a> ·
    <a href="CONTRIBUTING.md">مشارکت</a>
  </p>
  <a href="https://github.com/FindFara/DameDast/actions/workflows/ci.yml"><img alt="وضعیت بیلد و تست" src="https://github.com/FindFara/DameDast/actions/workflows/ci.yml/badge.svg?branch=main"></a>
</div>

<div dir="rtl" lang="fa">

## امکانات

- مدیریت حساب‌ها، بودجه‌ها، اقساط و سرمایه‌گذاری‌ها
- یادداشت، کارها، روتین‌ها و تمرین زبان همراه با تقویم شمسی
- نصب به‌صورت وب‌اپ، استفاده در حالت مهمان و همگام‌سازی با ورود گوگل

## اجرا با Docker

از فایل <code dir="ltr">.env.example</code> یک کپی به نام <code dir="ltr">.env</code> بگیرید و مقدار <code dir="ltr">POSTGRES_PASSWORD</code> را تنظیم کنید.

</div>

```sh
docker compose up -d --build
```

<div dir="rtl" lang="fa">

نشانی تنظیم‌شده در <code dir="ltr">DOMAIN</code> را باز کنید. مراحل اجرای محلی، تست و راه‌اندازی HTTPS در [راهنمای توسعه](docs/DEVELOPMENT.md) آمده است.

| مسیر | محتوا |
| --- | --- |
| [`src/`](src/) | سرویس ASP.NET Core 10، رابط وب و افزونه |
| [`tests/`](tests/) | تست‌های دات‌نت و جاوااسکریپت |
| [`docs/`](docs/) | مستندات معماری، امکانات و استقرار |
| [`assets/`](assets/) | تصاویر مستندات |

[گزارش خطا یا پیشنهاد قابلیت](https://github.com/FindFara/DameDast/issues/new/choose) · [گزارش خصوصی مشکل امنیتی](SECURITY.md)

</div>
