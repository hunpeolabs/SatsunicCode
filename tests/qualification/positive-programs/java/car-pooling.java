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
TreeMap<Long,Long> delta=new TreeMap<>();for(Object raw:list(d.get("trips"))){Map<String,Object> t=obj(raw);long n=num(t.get("passengers"));delta.merge(num(t.get("start")),n,Long::sum);delta.merge(num(t.get("end")),-n,Long::sum);}long count=0,cap=num(d.get("capacity"));for(long n:delta.values()){count+=n;if(count>cap)return false;}return true;
    }
}
