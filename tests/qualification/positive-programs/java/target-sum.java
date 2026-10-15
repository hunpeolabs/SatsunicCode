import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static java.math.BigInteger bi(long x){return java.math.BigInteger.valueOf(x);}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Map<Long,java.math.BigInteger> counts=new HashMap<>();counts.put(0L,bi(1));for(long x:arr(d.get("values"))){Map<Long,java.math.BigInteger> next=new HashMap<>();for(var e:counts.entrySet()){next.merge(e.getKey()+x,e.getValue(),java.math.BigInteger::add);next.merge(e.getKey()-x,e.getValue(),java.math.BigInteger::add);}counts=next;}return counts.getOrDefault(num(d.get("target")),bi(0)).toString();
    }
}
