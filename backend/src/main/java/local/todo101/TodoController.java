package local.todo101;

import com.fasterxml.jackson.databind.JsonNode;
import java.sql.Statement;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/todos")
public class TodoController {
    public record Todo(long id, String title, boolean completed) {}

    private static final RowMapper<Todo> TODO_MAPPER = (result, rowNumber) ->
            new Todo(result.getLong("id"), result.getString("title"), result.getBoolean("completed"));

    private final JdbcTemplate jdbc;

    public TodoController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Todo> list() {
        return jdbc.query("SELECT id, title, completed FROM todos ORDER BY id DESC", TODO_MAPPER);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Todo create(@RequestBody JsonNode body) {
        JsonNode titleNode = body.get("title");
        if (titleNode == null || !titleNode.isTextual()) {
            throw invalid("title 必须为字符串");
        }
        String title = titleNode.textValue().strip();
        int length = title.codePointCount(0, title.length());
        if (length < 1 || length > 200) {
            throw invalid("title 去除首尾空白后长度必须为 1–200");
        }
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(
                    "INSERT INTO todos (title, completed) VALUES (?, FALSE)", Statement.RETURN_GENERATED_KEYS);
            statement.setString(1, title);
            return statement;
        }, keys);
        Number id = keys.getKey();
        if (id == null) {
            throw new IllegalStateException("数据库未返回新增 id");
        }
        return new Todo(id.longValue(), title, false);
    }

    @PatchMapping("/{id}")
    public Todo update(@PathVariable("id") String rawId, @RequestBody JsonNode body) {
        long id = parseId(rawId);
        JsonNode completed = body.get("completed");
        if (completed == null || !completed.isBoolean()) {
            throw invalid("completed 必须为布尔值");
        }
        jdbc.update("UPDATE todos SET completed = ? WHERE id = ?", completed.booleanValue(), id);
        List<Todo> todos = jdbc.query(
                "SELECT id, title, completed FROM todos WHERE id = ?", TODO_MAPPER, id);
        if (todos.isEmpty()) {
            throw missing();
        }
        return todos.getFirst();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") String rawId) {
        long id = parseId(rawId);
        if (jdbc.update("DELETE FROM todos WHERE id = ?", id) == 0) {
            throw missing();
        }
    }

    private static long parseId(String rawId) {
        if (!rawId.matches("[0-9]+")) {
            throw invalid("id 必须为正整数");
        }
        try {
            long id = Long.parseLong(rawId);
            if (id > 0) {
                return id;
            }
        } catch (NumberFormatException ignored) {
        }
        throw invalid("id 必须为正整数且不超过 BIGINT 范围");
    }

    private static ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "待办不存在");
    }
}
