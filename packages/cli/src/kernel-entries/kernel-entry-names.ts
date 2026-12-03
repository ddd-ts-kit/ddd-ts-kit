/**
 * Every name the kernel exports, types included, under the entry that exports it: the root, which
 * holds the domain, then one entry per layer and topic. A name lives in one entry. The
 * declarations entry is left out: no name ever moved to it or from it. A spec holds the table to
 * the sources of the kernel: a name the kernel adds, moves or removes fails it until it is
 * written here.
 */
export const KERNEL_ENTRY_NAMES: Readonly<Record<string, readonly string[]>> = {
  '@ddd-ts-kit/kernel': names(`
    AggregateHistory AggregateRoot AggregateSnapshot Appliers CONCURRENCY_CONFLICT CodeOf ConceptError
    ConcurrencyError ConcurrencyReason ConflictError DomainError DomainErrorJson DomainEvent DomainRefusal
    ERASED_PERSONAL_DATA Entity Err EventSourcedAggregate EventStamp FactualRefusal ForbiddenTransition
    InvalidStateMachineError InvariantViolation NamedDomainEvent NotFoundError Ok PRECONDITION_FAILED
    PreconditionFailedError PropValue Refusal RefusalFact RefusalFacts RefusalOf Repository Result
    StateMachine StateMachineDeclaration StateMachineDescription StoredFile TransitionDeclaration
    TransitionError ValueObject ValueObjectProps defineStateMachine err eventIdOf isNewer isRefusal
    isTenantId mermaidOfStateMachine ok rankOf ranked unwrap
  `),
  '@ddd-ts-kit/kernel/application': names(`
    AcquireOptions Actor ActorAttribute ActorContext ActorExtensions ActorType Actored AdvisoryLockOptions
    AfterCommitFailure Appended AuditActor AuditCategory AuditChange AuditChanges AuditEntry
    AuditEntryExtensionValues AuditEntryExtensions AuditFilter AuditJson AuditOutcome AuditReader AuditRecord
    AuditResource AuditScalar AuditSortField AuditStamp AuditTrail AuthenticationMethod AuthenticationStrength
    AuthorizedCommand AuthorizedQuery BackgroundJob BackgroundJobExecution BackgroundJobOptions
    BackgroundJobPayloadSchema BackgroundJobPolicy BackgroundJobStart BackgroundJobType BusMiddleware
    CREDENTIAL_KEYS Cache CacheEntryOptions CacheInvalidation CacheKey CachePurgePayload CachePurgeRequest
    CachePurger CheckpointStore Clock Command CommandBus CommandHandler ContentExpectation ContentRule
    ContentRules Counter Criteria CriteriaDeclaration CriteriaDefinition CriteriaDefinitionError CriteriaLimits
    CriteriaParts CriteriaPlan CriteriaViolation CriteriaViolationCode CronSchedule CursorPageInput
    CursorPageRequest CursorPosition DEFAULT_CRITERIA_LIMITS DEFAULT_PAGE_LIMITS DataSubjectErasedDefinition
    DataSubjectErasedParseError DataSubjectErasedPayload DataSubjectErasure DataSubjectErasureReport
    DataSubjectExport DependencyKind DescribeErrorOptions DomainEventCallback DomainEventDispatcher
    DomainEventPhase DomainEventSubscription DownloadUrlOptions DuplicateHandlerError DuplicateJobError
    DurationText ElevationOptions EnqueueOptions EnqueuedBy EnqueuedJob ErasedValue
    ErasureMode ErrorDescription ErrorIdentity ErrorOrigin ErrorReport ErrorReportExtensionValues
    ErrorReportExtensions ErrorReportSource ErrorReporter ErrorSeverity EventBus EventDelivery EventEnvelope
    EventExecutionOptions EventStore EventStreamTenantError EventSubscribers EventToAppend
    ExecutionContext ExecutionContextExtensionValues ExecutionContextExtensions ExecutionContextInit
    ExecutionOrigin ExecutionScope FieldDeclaration FieldOf FieldRule FieldType FieldTypeOf FieldValue
    FileContent FileError FileKeys FileMetadata FileScanner FileSource FileStaging FileStorage FileUpload
    FilterCondition FilterGroup FilterNode FilterOperand FilterOperator Filters Gauge HandlerNotFoundError
    HandlerRegistration HeldStream Histogram HydratedPage Hydration HydrationPolicy HydrationTimeoutError
    HydrationWarning INVALID_CRITERIA INVALID_PAGE_REQUEST IdGenerator InspectionLimits IntegrationEvent
    IntegrationEventCallback IntegrationEventPublisher IntegrationEventSubscriber IntervalSchedule
    InvalidCriteriaError InvalidDataSubjectErasedError InvalidJobScheduleError InvalidPageRequestError
    InvalidPersonalFieldsError InvalidTenantElevationError InvalidTenantIdError IsHiddenKey JobBackoff
    JobDefinition JobDescription JobExecution JobExecutionStart JobOptions JobOutcome JobPolicy JobProgress
    JobQueue JobRun JobSchedule JobScheduler JobSettings KitCode KitCodes KnownActorAttributes LOG_LEVELS
    ListedFile Lock LockHandle LogFields LogLevel LogValue Logger MAX_SIGNED_URL_SECONDS MaskedValue Message
    MessageInfo MessageType MetricLabels Metrics NAMED_ONLY_MEDIA_TYPES NOT_IMPLEMENTED NoCurrentActorError
    NoCurrentTenantError NoExecutionContextError NotADataSubjectIdError OffsetPageInput OffsetPageRequest
    OperandOf OperatorOf PERSONAL_DATA_EXPORT_FORMAT Page PageLimits PageRequest ParsedCron ParsedInterval
    ParsedJobSchedule PayloadIssue PendingUpload PendingUploadLink PersonalDataCopy PersonalDataErasure
    PersonalDataExport PersonalDataExportDocument PersonalDataPurgeReport PersonalDataRecord
    PersonalDataRecordEvent PersonalDataRetention PersonalDataValue PersonalFields PersonalFieldsOptions
    PersonalValue Predicate PredicateGroup PredicateTest ProcessDecision ProcessManager ProcessRunner
    ProcessStore ProcessTimeout ProcessTimeoutDue ProcessType ProcessedEventStore ProjectionRebuildReport
    ProjectionToRebuild PutOptions Query QueryBus QueryHandler QueuedJob QueuedJobStatus REDACTED RateLimit
    RateLimitDecision RateLimitWindowCount RateLimiter ReadModelRows ReadModelSource ReadModelStore
    ReadModelTable ReadModelTableState ReadModelWrite ReadScope ReadScopeMapping ReceivedFile ResultOf Retention
    RetentionPeriod SCRUBBED_MESSAGE SIGNED_MEDIA_TYPES STAGING_PREFIX ScanVerdict ScheduledJob ScopeRestriction
    ScopedCriteria SearchedRows ServedFileStorage Session SessionClient SessionExtensionValues SessionExtensions
    SessionScope SessionScopes SignedDownload SignedUpload SignedUrl SnapshotStore Sort SortDirection StampedRow
    StatedContentRule StoredData StoredEvent StoredEventData StoredEventSpec StoredEventType StoredEventTypes
    StoredJson StoredProcess StoredSnapshot SubjectKey SubjectKeyStore Subscription TENANT_ELEVATION_ACTION
    TEXT_MEDIA_TYPES TenantDirectory TenantElevation TenantReach TenantScoped TextRule TextSearch TouchedKey
    UNWRITABLE_FIELDS UndecidedError UnitOfWork UnknownDataSubjectError UnknownJobError UnmappedReadScopeError
    UnreadableEventError UnreadableProcessStateError Upcaster UpdateStamp UploadUrlOptions UseCase
    WaitingOptions WrittenSchedule acceptsMediaType acquiring acrossTenants anonymousActor anonymousSession
    assertContent assertExpiry assertFileKey assertFinalKey assertNamesTenant assertStreamReach assertTenantId
    backgroundJobPolicy cacheKey cacheTag contentDisposition contentMatches contentRuleDefects contentRuleOf
    cursorPage dataSubjectErasedV1 decodeCursor defineCriteria defineStoredEvent describeError
    describeErrorFields describeJobSchedule eachTenant encodeCursor eraseDataSubject errorReportOf
    evaluateCriteria evaluatePlan executionContext executionContextOfBackgroundJob executionContextOfEvent
    executionContextOfJob expectVersion expiredBefore exportDataSubject foldCase hasScope hiddenKeys hydrate
    identifyError inEachTenant inEventScope isActor isActored isAnonymous isAuthenticated isCredentialKey
    isDataSubjectId isErasedValue isExpired isFileKey isImpersonated isJobName isPastDeadline
    isPersonalDataRetention isSession isStoredData isStoredList isSystem isTenantMember isTextSearch
    isUnexpectedError isUtf8 jobPolicy jobScheduleOf logFieldsOf mapPage mediaTypeOf messagingSystemOf
    offsetPage pageOf pageOfPlan parseDuration parseJobSchedule personalData personalDataValueOf personalFields
    planCriteria processTimeoutDuePayload purgeExpiredPersonalData rateLimitDecisionOf recordsInEachTenant
    reportOnce restamped retryDelayMs safely sameStamp scoped scopedPublisher selectRows signatureOf stagedKeyOf
    stampCreation stampOf stampUpdate storedDataOf systemActor systemSession tenantCacheKey tenantCacheTags
    tenantKey tenantReachOf tenantScopeOf tenantsOf undecided validateCriteria withActor
  `),
  '@ddd-ts-kit/kernel/infrastructure': names(`
    AdvisoryLockOutsideUnitOfWorkError AfterCommitFailureSinks AggregateMapping AggregateSave
    AsyncLocalStorageActorContext AsyncLocalStorageExecutionScope CommitStep CrashingProcess DeadLetterError
    DeadLetterReports DeadLetterReportsOptions DeliveryFailure InMemoryCache InMemoryCacheInvalidation
    InMemoryCacheOptions InMemoryCachePurger InMemoryCommandBus InMemoryDomainEventDispatcher
    InMemoryErrorReporter InMemoryEventBus InMemoryLock InMemoryLogger InMemoryLoggerOptions InMemoryMetrics
    InMemoryPersonalData InMemoryPersonalDataOptions InMemoryProcessStore InMemoryProcessedEventStore
    InMemoryQueryBus InMemoryRateLimiter InMemoryTenantDirectory InMemoryUnitOfWork LogEntry MetricKind
    MetricSample NoopErrorReporter NoopLogger NoopMetrics NotNullablePersonalColumnError ProcessFailureOptions
    PublishedCacheInvalidation PublishedCacheInvalidationOptions PurgingPublisher RepeatedCachePurger
    RepeatedCachePurgerOptions ReportedError RollbackMap RowStatements SERVICE_UNAVAILABLE SaveAfterCommitError
    ScopedActorContext StreamChanges SystemClock TENANT_ISOLATION_POLICIES TENANT_SETTINGS
    TransactionConflictError TransactionProbe TransactionTimeoutError UniqueViolationError
    UnitOfWorkAbortedError UnitOfWorkStage UnscopedUnitOfWorkError UuidGenerator VersionStep advisoryLockKey
    afterCommit aggregateMapper announceDomainEvents appendChanges atCommit dispatchingOnSave
    errorReportingMiddleware idempotent loadedAt onRollback optimisticUpdate pseudonymisedValueOf
    recordedEventsOf reportAfterCommitFailures reportProcessFailures saveAggregateRow schemaNameOf
    takeRecordedEvents tenantPolicyExpressions tenantSettingValues unitOfWorkMiddleware unitOfWorkOver
    unitOfWorkStage whenCommitted
  `),
  '@ddd-ts-kit/kernel/event-sourcing': names(`
    CatchUpSubscription CatchUpSubscriptionParts EVENT_STORE_TABLES EventSerializer EventSerializerOptions
    EventSourcedRepository EventSourcedRepositoryParts EventSourcingStores EventStorePersonalDataExport
    EventStorePersonalDataExportOptions EventStoreProjectionRebuild EventStoreProjectionRebuildParts
    EventStoreRebuildReport EventStoreTablesOptions InMemoryCheckpointStore InMemoryEventStore
    InMemorySnapshotStore InMemorySubjectKeyStore PersonalDataCipher PostgresCheckpointStore PostgresEventStore
    PostgresSnapshotStore PostgresSubjectKeyStore SnapshotPolicy SubjectValues eventStoreTablesSql
    eventStoreTenantColumnSql postgresEventSourcing
  `),
  '@ddd-ts-kit/kernel/files': names(`
    AcceptEveryFileScanner FileInspection InMemoryFileStorage LocalFileStorage LocalFileStorageOptions
    PurgeStagedFiles SelfSignedFileStorage SignedLinkOptions StorageFileStaging TenantFileKeys UploadDesk
    fileUploadsMiddleware
  `),
  '@ddd-ts-kit/kernel/read-model': names(`
    InMemoryReadModelStore InMemoryReadModelTable ListedReadModel PostgresReadModelRebuild PostgresTraceColumns
    ProjectionRebuild ProjectionRebuildParts ReadModelInATable ReadModelKeyHeldElsewhereError
    ReadModelTableNotReadyError ReadModelTables ReadModelTablesAtStart ReadModelTablesNotReadyError
    ReadModelTablesReport RebuiltTable ShadowReadModelStore SqlRun StampedChange TableReadModelStore TracedTable
    writeIfNewer
  `),
  '@ddd-ts-kit/kernel/testing': names(`
    FixedActorContext FixedClock FixedExecutionScope RecordingCommandBus RecordingQueryBus SequentialIdGenerator
  `),
};

/** The names of one entry, as the lines below write them. */
function names(written: string): readonly string[] {
  return written.trim().split(/\s+/);
}
