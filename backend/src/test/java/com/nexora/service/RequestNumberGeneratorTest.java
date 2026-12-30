package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class RequestNumberGeneratorTest {

    private final RequestNumberGenerator generator = new RequestNumberGenerator();

    @Test
    void format_producesReadableNumbersStartingAtNxr1001() {
        assertThat(generator.format(1L)).isEqualTo("NXR-1001");
        assertThat(generator.format(24L)).isEqualTo("NXR-1024");
        assertThat(generator.format(9000L)).isEqualTo("NXR-10000");
    }

    @Test
    void temporary_placeholderFitsColumnAndIsUnique() {
        Set<String> values = new HashSet<>();
        for (int i = 0; i < 200; i++) {
            String value = generator.temporary();
            assertThat(value).startsWith("TMP-").hasSizeLessThanOrEqualTo(20);
            assertThat(values.add(value)).isTrue();
        }
    }
}
