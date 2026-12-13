// Loads a dictionary file into the database. Safe to run again.
import { readFileSync } from "node:fs";
import { openDatabase } from "../src/server/db.ts";
import { importWords } from "../src/server/words.ts";

const file = process.argv[2] ?? "dictionary.json";
const path = process.env.DATABASE_PATH ?? "data/app.db";
const db = openDatabase(path);
const usable = importWords(db, JSON.parse(readFileSync(file, "utf8")));
db.close();
console.log(`${usable} words ready to practise in ${path}`);
