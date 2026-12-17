---
translated_from: b66dca1e7ab6
---
Визначте `typedef enum { PONDELOK, UTOROK, STREDA, STVRTOK, PIATOK, SOBOTA, NEDELA } DEN;` і масив назв
`"pondelok"`, `"utorok"`, … , `"nedela"`.

На вході кілька цілих чисел. Для кожного числа `k` програма виводить рядок:

- якщо `k` не з проміжку від 0 до 6: `k: neplatny den`,
- інакше `k: nazov, nazov_nasledujuceho_dna`, а після цього `, vikend`, якщо день `k` — субота або неділя.
  Після неділі йде понеділок.

Для рішення про вихідний використайте `switch` над значенням типу `DEN`.

Приклад вхідних даних:

```
0 5 6
```

Приклад вихідних даних:

```
0: pondelok, utorok
5: sobota, nedela, vikend
6: nedela, pondelok, vikend
```
