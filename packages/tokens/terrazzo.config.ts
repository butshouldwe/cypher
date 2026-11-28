import { RECOMMENDED_CONFIG, type Config } from '@terrazzo/parser';
import legacyJson from './plugins/legacy-json.ts';
import resolvedJson from './plugins/resolved-json.ts';

export default {
  tokens: ['./src/cypher.resolver.json'],
  outDir: './dist/',
  alphabetize: false,
  plugins: [legacyJson(), resolvedJson()],
  lint: { rules: { ...RECOMMENDED_CONFIG, 'core/consistent-naming': 'off' } },
} satisfies Config;
