export default [
  {
    files:["**/*.{js,jsx}"],
    ignores:["dist/**","node_modules/**"],
    languageOptions:{ecmaVersion:"latest",sourceType:"module",parserOptions:{ecmaFeatures:{jsx:true}}},
    rules:{}
  }
];
