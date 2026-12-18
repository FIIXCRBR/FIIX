Kód:

```c
int a = 4, b = 9;
int *p = &a, *q = &b;
*p = *q + 1;
q = p;
*q = *q * 2;
```

Napíšte hodnoty po vykonaní kódu.
