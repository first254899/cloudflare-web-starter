type FeatureCors = {
  prefix: string;
  methods: string[];
  headers: string[];
  credentials?: boolean;
};
const policies: FeatureCors[] = [];

export function allowFeatureCors(policy: FeatureCors) {
  policies.push(policy);
}

export function corsPolicy(path: string) {
  return policies.find(
    ({ prefix }) => path === prefix || path.startsWith(`${prefix}/`),
  );
}
