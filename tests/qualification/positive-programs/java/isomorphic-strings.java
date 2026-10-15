import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String a=str(d.get("a")),b=str(d.get("b"));if(a.length()!=b.length())return false;Map<Character,Character> ab=new HashMap<>(),ba=new HashMap<>();for(int i=0;i<a.length();i++){char x=a.charAt(i),y=b.charAt(i);if(ab.containsKey(x)&&ab.get(x)!=y||ba.containsKey(y)&&ba.get(y)!=x)return false;ab.put(x,y);ba.put(y,x);}return true;
    }
}
