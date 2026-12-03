package local.todo101;

import java.io.IOException;
import java.util.Map;
import java.util.Properties;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class VersionController {
    private final Map<String, String> release;

    public VersionController() throws IOException {
        Properties properties = new Properties();
        try (var input = new ClassPathResource("release.properties").getInputStream()) {
            properties.load(input);
        }
        release = Map.of("version", properties.getProperty("version"),
                "commit", properties.getProperty("commit"));
    }

    @GetMapping("/api/version")
    public ResponseEntity<Map<String, String>> version() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(release);
    }
}
