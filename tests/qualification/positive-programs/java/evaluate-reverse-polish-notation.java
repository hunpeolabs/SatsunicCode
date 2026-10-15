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
Deque<Long>s=new ArrayDeque<>();for(Object o:list(d.get("tokens"))){String t=str(o);if(t.matches("-?[0-9]+"))s.push(Long.parseLong(t));else{long r=s.pop(),l=s.pop();s.push(t.equals("+")?l+r:t.equals("-")?l-r:t.equals("*")?l*r:l/r);}}return s.pop();
    }
}
