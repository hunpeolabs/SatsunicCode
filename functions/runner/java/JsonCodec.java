package feedcode.runner;

import java.lang.reflect.Array;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Bounded standard-library JSON codec. No learner loading, process, verdict or authority. */
public final class JsonCodec {
    private static final int MAX_INPUT = 262144;
    private static final int MAX_OUTPUT = 65536;
    private static final int MAX_NODES = 65536;
    private static final int MAX_DEPTH = 32;

    private JsonCodec() {}

    public static Object parse(byte[] raw) {
        if (raw == null || raw.length == 0 || raw.length > MAX_INPUT) throw invalid();
        try {
            String input = StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(raw)).toString();
            Parser parser = new Parser(input);
            Object result = parser.value(0);
            parser.space();
            if (parser.at != input.length()) throw invalid();
            return result;
        } catch (java.nio.charset.CharacterCodingException error) {
            throw invalid();
        }
    }

    public static byte[] serialize(Object value) {
        Writer writer = new Writer();
        writer.value(value, 0);
        byte[] result = writer.output.toString().getBytes(StandardCharsets.UTF_8);
        if (result.length > MAX_OUTPUT) throw invalid();
        return result;
    }

    private static IllegalArgumentException invalid() {
        return new IllegalArgumentException("INVALID_JSON_DATA");
    }

    private static void validSurrogates(String value) {
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (Character.isHighSurrogate(c)) {
                if (++i >= value.length() || !Character.isLowSurrogate(value.charAt(i))) throw invalid();
            } else if (Character.isLowSurrogate(c)) throw invalid();
        }
    }

    private static final class Parser {
        private final String input;
        private int at;
        private int nodes;
        Parser(String input) { this.input = input; }
        void space() {
            while (at < input.length()) {
                char c = input.charAt(at);
                if (c != ' ' && c != '\n' && c != '\r' && c != '\t') break;
                at++;
            }
        }
        private boolean take(char c) {
            if (at < input.length() && input.charAt(at) == c) { at++; return true; }
            return false;
        }
        Object value(int depth) {
            if (++nodes > MAX_NODES || depth > MAX_DEPTH) throw invalid();
            space();
            if (at >= input.length()) throw invalid();
            char c = input.charAt(at);
            if (c == '"') return string();
            if (take('{')) {
                LinkedHashMap<String, Object> map = new LinkedHashMap<>();
                space();
                if (take('}')) return map;
                do {
                    space();
                    if (at >= input.length() || input.charAt(at) != '"') throw invalid();
                    String key = string();
                    if (map.containsKey(key)) throw invalid();
                    space(); if (!take(':')) throw invalid();
                    map.put(key, value(depth + 1)); space();
                    if (take('}')) return map;
                } while (take(','));
                throw invalid();
            }
            if (take('[')) {
                List<Object> list = new ArrayList<>();
                space(); if (take(']')) return list;
                do {
                    list.add(value(depth + 1)); space();
                    if (take(']')) return list;
                } while (take(','));
                throw invalid();
            }
            for (String literal : new String[]{"true", "false", "null"}) {
                if (input.startsWith(literal, at)) {
                    at += literal.length();
                    return literal.equals("null") ? null : Boolean.valueOf(literal);
                }
            }
            return number();
        }
        private String string() {
            if (!take('"')) throw invalid();
            StringBuilder text = new StringBuilder();
            while (at < input.length()) {
                char c = input.charAt(at++);
                if (c == '"') { String result = text.toString(); validSurrogates(result); return result; }
                if (c < 32) throw invalid();
                if (c == '\\') {
                    if (at >= input.length()) throw invalid();
                    char escape = input.charAt(at++);
                    switch (escape) {
                        case '"': c = '"'; break;
                        case '\\': c = '\\'; break;
                        case '/': c = '/'; break;
                        case 'b': c = '\b'; break;
                        case 'f': c = '\f'; break;
                        case 'n': c = '\n'; break;
                        case 'r': c = '\r'; break;
                        case 't': c = '\t'; break;
                        case 'u':
                            if (at + 4 > input.length()) throw invalid();
                            int code = 0;
                            for (int i = 0; i < 4; i++) {
                                char digit = input.charAt(at++);
                                int n = digit >= '0' && digit <= '9' ? digit - '0' :
                                    digit >= 'a' && digit <= 'f' ? digit - 'a' + 10 :
                                    digit >= 'A' && digit <= 'F' ? digit - 'A' + 10 : -1;
                                if (n < 0) throw invalid();
                                code = code * 16 + n;
                            }
                            c = (char) code; break;
                        default: throw invalid();
                    }
                }
                text.append(c);
            }
            throw invalid();
        }
        private boolean digit() { return at < input.length() && input.charAt(at) >= '0' && input.charAt(at) <= '9'; }
        private Number number() {
            int start = at;
            take('-');
            if (take('0')) { if (digit()) throw invalid(); }
            else {
                if (!digit() || input.charAt(at) == '0') throw invalid();
                while (digit()) at++;
            }
            boolean fractional = false;
            if (take('.')) { fractional = true; if (!digit()) throw invalid(); while (digit()) at++; }
            if (take('e') || take('E')) {
                fractional = true;
                if (!take('+')) take('-');
                if (!digit()) throw invalid(); while (digit()) at++;
            }
            try {
                String raw = input.substring(start, at);
                if (!fractional) return Long.valueOf(raw);
                double value = Double.parseDouble(raw);
                if (!Double.isFinite(value)) throw invalid();
                return value;
            } catch (NumberFormatException error) { throw invalid(); }
        }
    }

    private static final class Writer {
        private final StringBuilder output = new StringBuilder();
        private final IdentityHashMap<Object, Boolean> active = new IdentityHashMap<>();
        private int nodes;
        private void append(String text) {
            if (text.length() > MAX_OUTPUT - output.length()) throw invalid();
            output.append(text);
        }
        private void string(String text) {
            validSurrogates(text); append("\"");
            for (int i = 0; i < text.length(); i++) {
                char c = text.charAt(i);
                if (c == '"' || c == '\\') append("\\" + c);
                else if (c < 32) append(String.format(java.util.Locale.ROOT, "\\u%04x", (int)c));
                else append(String.valueOf(c));
            }
            append("\"");
        }
        void value(Object value, int depth) {
            if (++nodes > MAX_NODES || depth > MAX_DEPTH) throw invalid();
            if (value == null) { append("null"); return; }
            if (value instanceof Boolean) { append(value.toString()); return; }
            if (value instanceof String) { string((String)value); return; }
            if (value instanceof Byte || value instanceof Short || value instanceof Integer || value instanceof Long) {
                append(value.toString()); return;
            }
            if (value instanceof Float || value instanceof Double) {
                if (!Double.isFinite(((Number)value).doubleValue())) throw invalid();
                append(value.toString()); return;
            }
            if (active.put(value, Boolean.TRUE) != null) throw invalid();
            try {
                if (value instanceof Map<?, ?>) {
                    append("{"); boolean first = true;
                    for (Map.Entry<?, ?> entry : ((Map<?, ?>)value).entrySet()) {
                        if (!(entry.getKey() instanceof String)) throw invalid();
                        if (!first) append(","); first = false;
                        string((String)entry.getKey()); append(":"); value(entry.getValue(), depth + 1);
                    }
                    append("}"); return;
                }
                if (value instanceof List<?> || value.getClass().isArray()) {
                    int length = value instanceof List<?> ? ((List<?>)value).size() : Array.getLength(value);
                    if (length > MAX_NODES) throw invalid();
                    append("[");
                    for (int i = 0; i < length; i++) {
                        if (i > 0) append(",");
                        value(value instanceof List<?> ? ((List<?>)value).get(i) : Array.get(value, i), depth + 1);
                    }
                    append("]"); return;
                }
                throw invalid();
            } finally { active.remove(value); }
        }
    }
}
