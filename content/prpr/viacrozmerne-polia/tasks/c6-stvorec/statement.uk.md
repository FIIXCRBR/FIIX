---
translated_from: b91bd75c7be3
---
Програма працює зі статичним масивом `int a[N][N]` для `#define N 20`. Зчитує `n`, і якщо `n < 1` або
`n > N`, виводить `Zly rozmer` і завершується. Інакше зчитує `n × n` цілих чисел у лівий верхній кут масиву.

Напишіть функції `int hlavna(int a[][N], int n)` і `int vedlajsia(int a[][N], int n)` для суми головної
(`a[i][i]`) і побічної (`a[i][n - 1 - i]`) діагоналі та функцію `int symetricka(int a[][N], int n)`, яка
повертає 1, якщо `a[i][j] == a[j][i]` для всіх `i`, `j`.

Вивід: `Hlavna: `, `Vedlajsia: ` із сумами, а потім `symetricka` або `nesymetricka`.

Приклад вхідних даних:

```
3
1 2 3
2 5 6
3 6 9
```

Приклад вихідних даних:

```
Hlavna: 15
Vedlajsia: 11
symetricka
```
