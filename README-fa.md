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

## اجرا با فایل SQLite و داده‌های نمونه

فایل دیتابیس پرشده در [examples/sqlite-demo/damedast-demo.db](examples/sqlite-demo/damedast-demo.db) داخل ریپو قرار دارد. با نصب .NET 10 از ریشهٔ ریپو اجرا کنید:

</div>

```sh
dotnet run --project src/DameDast.Web --launch-profile LocalSqliteSample
```

<div dir="rtl" lang="fa">

نشانی <http://localhost:5000/dastpor#profile> را باز کنید و با نام کاربری `demo` و رمز `DameDastDemo2026!` وارد شوید. داده‌ها از SQLite خوانده می‌شوند. اجرای اول یک کپی کاری جدا می‌سازد و اجرای مجدد تغییرات آن را نگه می‌دارد. [راهنمای فایل نمونه](examples/sqlite-demo/README.md)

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

## محصولات دم‌دست

| محصول | مسیر در نسخهٔ نصب‌شده | کارکرد |
| --- | --- | --- |
| دم‌دست | `/` | ساعت، تقویم، پیوندها، جست‌وجو و ابزارهای عمومی |
| دست‌پر | `/dastpor` | حساب‌ها، درآمد و هزینه، سرمایه‌گذاری، قسط و گزارش |
| سروسامون | `/sarosamoon` | کارها، یادداشت‌ها، تقویم، اهداف و پیگیری روتین‌ها در روزبه‌روز |
| سرزبون | `/sarzaboon` | لغت، گرامر، نوشتن، فلش‌کارت و تقویم یادگیری |

برای جابه‌جایی، از منوی «محصول‌ها» استفاده کنید. هر محصول چیدمان ویجت خودش را ذخیره می‌کند. غیرفعال‌کردن محصول داده‌ها و چیدمان آن را حفظ می‌کند.

برای ارتقای نصب‌های موجود، [راهنمای مهاجرت](docs/MIGRATION_GUIDE.md) را دنبال کنید. جزئیات فنی در [معماری](docs/ARCHITECTURE.md)، [ماژول‌ها](docs/MODULES.md)، [دیتابیس](docs/DATABASE.md)، [موتور میز کار](docs/WORKSPACE_ENGINE.md)، [توسعهٔ ویجت](docs/WIDGET_DEVELOPMENT.md) و [سیستم طراحی](docs/DESIGN_SYSTEM.md) آمده است.
