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
Map<Long,Integer>freq=new HashMap<>();Map<Integer,Deque<Long>>groups=new HashMap<>();int max=0;List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);if(str(o.get("op")).equals("push")){long v=num(o.get("value"));int f=freq.getOrDefault(v,0)+1;freq.put(v,f);groups.computeIfAbsent(f,k->new ArrayDeque<>()).push(v);max=Math.max(max,f);out.add(null);}else if(max==0)out.add(null);else{Deque<Long>g=groups.get(max);long v=g.pop();freq.put(v,freq.get(v)-1);if(g.isEmpty())max--;out.add(v);}}return out;
    }
}
