package feedcode.runner;

import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.nio.file.Files;
import java.nio.file.Path;

/** Unprivileged child only. Every returned byte remains untrusted learner output. */
public final class JsonBridge {
    private JsonBridge() {}

    public static void main(String[] args) throws Exception {
        // The root supervisor sets UID/GID and resource limits before this JVM is started.
        // Fail closed if someone invokes the learner loader outside that remote child boundary.
        if (args.length != 0 || !"Linux".equals(System.getProperty("os.name")))
            throw new IllegalStateException("REMOTE_CHILD_REQUIRED");
        String status = Files.readString(Path.of("/proc/self/status"));
        boolean uid = false, gid = false;
        for (String line : status.split("\n")) {
            if (line.startsWith("Uid:") || line.startsWith("Gid:")) {
                String[] fields = line.trim().split("\\s+");
                boolean valid = fields.length == 5;
                for (int i = 1; i < fields.length; i++) valid &= "65534".equals(fields[i]);
                if (line.startsWith("Uid:")) uid = valid; else gid = valid;
            }
        }
        if (!uid || !gid) throw new IllegalStateException("REMOTE_CHILD_REQUIRED");
        byte[] input = System.in.readNBytes(262145);
        if (input.length > 262144) throw new IllegalArgumentException("INPUT_LIMIT");
        Object value = JsonCodec.parse(input);
        Class<?> solution = Class.forName("Solution");
        Method solve = solution.getDeclaredMethod("solve", Object.class);
        if (!Modifier.isPublic(solve.getModifiers()) || !Modifier.isStatic(solve.getModifiers()) ||
            solve.getReturnType() != Object.class) throw new IllegalArgumentException("INVALID_SOLVE_INTERFACE");
        // Starter Solution is package-private in the default package. Child-local reflection only.
        solve.setAccessible(true);
        Object result = solve.invoke(null, value);
        System.out.write(JsonCodec.serialize(result));
        System.out.flush();
    }
}
