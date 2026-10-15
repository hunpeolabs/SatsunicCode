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
long[] a=arr(d.get("values"));Deque<Long> stack=new ArrayDeque<>();Map<Long,Long> next=new HashMap<>();for(long v:a){while(!stack.isEmpty()&&stack.peek()<v)next.put(stack.pop(),v);stack.push(v);}List<Object> out=new ArrayList<>();for(long q:arr(d.get("queries")))out.add(next.get(q));return out;
    }
}
