import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const app = express();
const port = 3000;

const db = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

app.get("/", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT country_code FROM visited_countries"
    );

    const countries = result.rows.map((row) => row.country_code);

    res.render("index.ejs", {
      countries,
      total: countries.length,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Something went wrong");
  }
});

app.post("/add", async (req, res) => {
  try {
    const country = req.body.country;

    const result = await db.query(
      "SELECT country_code FROM country_list WHERE country_name ILIKE $1",
      [country]
    );

    if (result.rows.length === 0) {
      const visitedResult = await db.query(
        "SELECT country_code FROM visited_countries"
      );

      const countries = visitedResult.rows.map((row) => row.country_code);

      return res.render("index.ejs", {
        countries,
        total: countries.length,
        error: "Country does not exist, try again.",
      });
    }

    const countryCode = result.rows[0].country_code;

    await db.query(
      "INSERT INTO visited_countries (country_code) VALUES ($1)",
      [countryCode]
    );

    res.redirect("/");
  } catch (err) {
    if (err.code === "23505") {
      const visitedResult = await db.query(
        "SELECT country_code FROM visited_countries"
      );

      const countries = visitedResult.rows.map((row) => row.country_code);

      return res.render("index.ejs", {
        countries,
        total: countries.length,
        error: "Country has already been added, try again.",
      });
    }

    console.error(err);
    res.status(500).send("Something went wrong");
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});