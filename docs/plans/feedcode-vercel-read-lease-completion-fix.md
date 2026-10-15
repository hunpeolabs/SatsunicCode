# Read lease completion correction

Within approved full Run/Submit performance/recovery scope. Source shows controller acquires a 16-second provider-read lease but never releases on completed polls, delaying the next bounded poll even after the previous read has ended.

Add internal releaseReadLease transaction that changes expiry only for the exact owning leaseId and attempt; it cannot release another worker lease, mutate provider state or reconstruct any permit. Both receipt recovery and reconcile release in finally after aborting/finishing their reads. Existing deadline, maximum pages, polling budget and worker limits remain. Validate sequential immediate completion, concurrent readers, foreign/expired owner and error paths. No public API, schema, Auth, money settlement or production mutation.
