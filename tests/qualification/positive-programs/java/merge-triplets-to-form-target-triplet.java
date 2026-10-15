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
long[] target=arr(d.get("target"));boolean[] covered=new boolean[3];for(Object raw:list(d.get("triplets"))){long[] x=arr(raw);if(x[0]<=target[0]&&x[1]<=target[1]&&x[2]<=target[2])for(int i=0;i<3;i++)if(x[i]==target[i])covered[i]=true;}return covered[0]&&covered[1]&&covered[2];
    }
}
