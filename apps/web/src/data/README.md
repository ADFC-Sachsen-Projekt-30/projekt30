# Local Data

Some data is not that big, pretty static and third party servers might be
unreliable (overpass).

## Schools

Downloaded from https://schuldatenbank.sachsen.de/index.php?id=30 (via "Sachsen.de" > "Sächsische Schuldatenbank" -> "Datenexport" (see issue #2)). The query includes general school types 11–16 and 19 as well as Förderschulen school types 31–37.

```
curl 'https://schuldatenbank.sachsen.de/api/v1/schools?owner_extended=yes&school_type_key%5B%5D=11&school_type_key%5B%5D=12&school_type_key%5B%5D=15&school_type_key%5B%5D=13&school_type_key%5B%5D=14&school_type_key%5B%5D=16&school_type_key%5B%5D=19&school_type_key%5B%5D=31&school_type_key%5B%5D=32&school_type_key%5B%5D=33&school_type_key%5B%5D=34&school_type_key%5B%5D=35&school_type_key%5B%5D=36&school_type_key%5B%5D=37&fields%5B%5D=id&fields%5B%5D=name&fields%5B%5D=street&fields%5B%5D=postcode&fields%5B%5D=community&fields%5B%5D=community_key&fields%5B%5D=community_part&fields%5B%5D=community_part_key&fields%5B%5D=relocated&fields%5B%5D=longitude&fields%5B%5D=latitude&order%5B%5D=name&format=json' > schools.json
```

The response is a JSON array matching the Zod schema in `schools.ts`: one entry per school with an `id`, `name`, and `buildings` array containing address, community, relocation, and coordinate fields. Validate it before replacing `schools.json` (for example by parsing it and checking coordinates, fields, and duplicate IDs).

## Admin Units

Downloaded from https://www.lds.sachsen.de/?ID=2392&art_param=155 (via "Sachsen.de" > "Landesdirektion Sachsen" > "Region" > "Gemeindeverzeichnis" > "Datenexport")

```
curl https://www.lds.sachsen.de/gemverz/ > gemeindeverzeichnis.csv

python3 -c "import csv,json;print(json.dumps([{k:v for k,v in r.items() if k} for r in csv.DictReader(open('gemeindeverzeichnis.csv'), delimiter=';')], ensure_ascii=False))" > gemeindeverzeichnis.json
```
