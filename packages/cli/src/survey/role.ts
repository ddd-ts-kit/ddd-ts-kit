/**
 * What a file of a surveyed project is, as far as its path tells: a layer, a port wherever it is
 * kept, or a service, the file that holds the use cases of a project without layers.
 */
export type Role = 'domain' | 'application' | 'infrastructure' | 'presentation' | 'port' | 'service';
