import fs from "fs";
import csv from "csv-parser";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const db = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

await db.connect();

const results = [];

fs.createReadStream("/workspaces/codespaces-blank/countries.csv")
  .pipe(csv())
  .on("data", (data) => results.push(data))
  .on("end", async () => {
    try {
      for (const row of results) {
        await db.query(
          `INSERT INTO country_list (id, country_code, country_name)
           VALUES ($1, $2, $3)`,
          [row.id, row.country_code, row.country_name]
        );
      }

      console.log(`✅ Imported ${results.length} countries.`);
    } catch (err) {
      console.error(err);
    } finally {
      await db.end();
    }
  });