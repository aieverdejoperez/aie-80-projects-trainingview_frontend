import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';

const FrontmatterSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().min(1, 'Excerpt is required'),
  author: z.string().min(1, 'Author is required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (e.g. 2026-04-18)'),
  category: z.string(),
  featured: z.boolean().optional(),
  published: z.boolean().default(true),
});

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');

function validateAllMdx() {
  if (!fs.existsSync(CONTENT_DIR)) {
    // biome-ignore lint/suspicious/noConsole:
    console.log(`Content directory not found at ${CONTENT_DIR}`);
    return;
  }

  const files = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.mdx'));
  let hasErrors = false;

  // biome-ignore lint/suspicious/noConsole:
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
        // biome-ignore lint/suspicious/noConsole:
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
    // biome-ignore lint/suspicious/noConsole:
    console.log('\nAll MDX files are valid! 🎉');
  }
}

validateAllMdx();
