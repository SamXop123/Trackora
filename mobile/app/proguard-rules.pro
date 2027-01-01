# Trackora Mobile release rules.
# Room, WorkManager, DataStore and Compose ship their own consumer rules.
# kotlinx.serialization is only used through built-in serializers (no @Serializable classes),
# so no extra keep rules are required yet.
