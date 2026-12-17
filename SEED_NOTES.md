# Initial course setup
Create course records only after the first teacher account has been promoted:
```sql
insert into public.courses(title,subject,description,level,published,created_by)
select 'SHS Chemistry','Chemistry','WASSCE-aligned Chemistry lessons','SHS 1–3',true,id
from public.profiles where role in ('teacher','admin') order by created_at limit 1;
```
