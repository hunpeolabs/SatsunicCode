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
List<List<Long>> out=new ArrayList<>();int n=(int)num(d.get("rows"));for(int i=0;i<n;i++){List<Long> row=new ArrayList<>();for(int j=0;j<=i;j++)row.add(j==0||j==i?1L:out.get(i-1).get(j-1)+out.get(i-1).get(j));out.add(row);}return out;
    }
}
