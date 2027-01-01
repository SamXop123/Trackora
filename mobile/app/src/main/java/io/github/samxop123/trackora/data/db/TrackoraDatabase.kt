package io.github.samxop123.trackora.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [AppSessionEntity::class, PickupEventEntity::class, SyncStateEntity::class],
    version = 1,
    exportSchema = true,
)
abstract class TrackoraDatabase : RoomDatabase() {

    abstract fun sessionDao(): SessionDao

    companion object {
        const val DATABASE_NAME = "trackora_mobile.db"

        fun build(context: Context): TrackoraDatabase =
            Room.databaseBuilder(context.applicationContext, TrackoraDatabase::class.java, DATABASE_NAME)
                .build()
    }
}
