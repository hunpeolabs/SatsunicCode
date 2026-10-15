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
String s=str(d.get("senate"));Deque<Long> r=new ArrayDeque<>(),other=new ArrayDeque<>();for(int i=0;i<s.length();i++)(s.charAt(i)=='R'?r:other).add((long)i);while(!r.isEmpty()&&!other.isEmpty()){long x=r.remove(),y=other.remove();(x<y?r:other).add(Math.min(x,y)+s.length());}return r.isEmpty()?"Dire":"Radiant";
    }
}
