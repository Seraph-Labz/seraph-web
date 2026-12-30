# seraph-web
Next.js frontend for Seraph — cross-chain transaction explorer and bridge journey viewer.

Built by [Seraph Labs](https://github.com/Seraph-Labz). Domain: [seraphh.xyz](https://seraphh.xyz/).

## Running it

```sh
npm install
npm run dev
```

Set these before building: some pages are rendered at build time.

| Variable | Effect |
| --- | --- |
| `SERAPH_API_URL` | Address of the API in the `seraph` repo, for example `http://localhost:8080`. Everything shown is then real and no sample data appears anywhere. Unset, the explorer runs on sample data. |
| `SERAPH_EXPLORER` | Set to `1` to open the explorer in production. It is hidden otherwise. |
