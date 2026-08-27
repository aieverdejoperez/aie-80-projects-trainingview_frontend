import fs from 'node:fs';
import path from 'node:path';
// biome-ignore lint/suspicious/noConsole: Script requires console output
import matter from 'gray-matter';
import { z } from 'zod';

const FrontmatterSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().min(1, 'Excerpt is required'),
  author: z.string().min(1, 'Author is required'),
  date: z.string().regex(/^\d{1,2}\s+[a-z]+\s+\d{4}$/i, 'Invalid date format (e.g. 18 abril 2026)'),
  category: z.string(),
  featured: z.boolean().optional(),
  published: z.boolean().default(true),
});

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');

function validateAllMdx() {
  if (!fs.existsSync(CONTENT_DIR)) {
    console.log(`Content directory not found at ${CONTENT_DIR}`);
    return;
  }

  const files = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith('.mdx'));
  let hasErrors = false;

  console.log(`Found ${files.length} MDX files to validate.`);

  for (const file of files) {
    const filePath = path.join(CONTENT_DIR, file);
    try {
      const fileContents = fs.readFileSync(filePath, 'utf8');
      const rawData = matter(fileContents);
      
      const result = FrontmatterSchema.safeParse(rawData.data);
      if (!result.success) {
        hasErrors = true;
        console.error(`\n❌ Validation failed for ${file}:`);
        for (const err of result.error.errors) {
          console.error(`  - ${err.path.join('.')}: ${err.message}`);
        }
      } else {
        console.log(`✅ ${file} is valid`);
      }
    } catch (e) {
      hasErrors = true;
      console.error(`\n❌ Error parsing ${file}: ${e.message}`);
    }
  }

  if (hasErrors) {
    console.error('\nMDX validation failed. Please fix the errors above.');
    process.exit(1);
  } else {
    console.log('\nAll MDX files are valid! 🎉');
  }
}

validateAllMdx();
