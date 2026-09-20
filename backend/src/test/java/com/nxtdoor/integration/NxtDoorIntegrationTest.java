package com.nxtdoor.integration;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestExecutionListeners;
import org.springframework.test.context.TestExecutionListeners.MergeMode;

@SpringBootTest
@ActiveProfiles("test")
@TestExecutionListeners(listeners = TestDatabaseCleanupListener.class, mergeMode = MergeMode.MERGE_WITH_DEFAULTS)
public abstract class NxtDoorIntegrationTest {
}