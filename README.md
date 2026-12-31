# New Year Countdown — Amsterdam

Новогодний обратный отсчёт по Europe/Amsterdam. Полночь 1 января = 23:00 UTC 31 декабря. Приложение автоматически выбирает год и показывает поздравление в течение 1 января.

- TimeAPI (UTC, миллисекунды) и резервный Cloudflare trace; параллельные пробы, выбор по оценённой сетевой погрешности, компенсация половины RTT и монотонные часы между сверками. Сверка каждые 60 секунд, при возвращении на вкладку и вручную.
- Браузер не использует NTP напрямую; отображаемая оценка не гарантирует абсолютную точность сервера. При недоступности сети используется последняя сверка или время устройства с явным статусом.
- Финальные 10 секунд, анимированный салют, репетиция, полноэкранный режим, адаптивное оформление. Учитывается prefers-reduced-motion.
- Без сервера, зависимостей или сборки. Изображение и шрифты локальные.

## Локальный запуск

```bash
python3 -m http.server 8000
```

Открыть http://localhost:8000.

## GitHub Pages

В корне этого каталога:

```bash
git init -b main
git add .
git commit -m "Initial Amsterdam New Year countdown"
gh repo create ashipilov/new-year-countdown --public --source=. --remote=origin --push
gh api --method POST repos/ashipilov/new-year-countdown/pages -f 'source[branch]=main' -f 'source[path]=/'
```

После развертывания URL: https://ashipilov.github.io/new-year-countdown/

Для пользовательского поддомена создать DNS-запись CNAME, направленную на ashipilov.github.io (без протокола и пути), и установить тот же собственный поддомен в Settings → Pages → Custom domain. Не записывать ashipilov.github.io в файл CNAME: запись в этом файле должна содержать именно собственный поддомен.
